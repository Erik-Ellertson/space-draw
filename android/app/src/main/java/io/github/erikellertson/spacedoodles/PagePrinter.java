package io.github.erikellertson.spacedoodles;

import android.app.Activity;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.Rect;
import android.graphics.RectF;
import android.graphics.pdf.PdfDocument;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.os.ParcelFileDescriptor;
import android.print.PageRange;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintDocumentInfo;
import android.print.PrintManager;
import android.print.pdf.PrintedPdfDocument;

import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStreamReader;
import java.net.Socket;
import java.util.ArrayList;
import java.util.List;
import java.util.function.Consumer;

/** Prints a coloring page: with Android's own print window, or straight to the printers named in private/printer.txt if this copy has that file. */
final class PagePrinter {
    private final Activity app;
    private final List<String> printers = new ArrayList<>();

    PagePrinter(Activity app) {
        this.app = app;
        try (BufferedReader r = new BufferedReader(new InputStreamReader(app.getAssets().open("www/private/printer.txt")))) {
            for (String l = r.readLine(); l != null; l = r.readLine()) if (!l.trim().isEmpty() && !l.startsWith("#")) printers.add(l.trim());
        } catch (IOException e) {
            // the normal case: no printer of its own
        }
    }

    boolean direct() {
        return !printers.isEmpty();
    }

    /** Call it off the main thread. done: whether the printer took the page; not called when the print window opens instead. */
    void print(byte[] png, String name, Consumer<Boolean> done) {
        Bitmap page = BitmapFactory.decodeByteArray(png, 0, png.length);
        if (page == null) {
            done.accept(false);
            return;
        }
        Socket s = null;
        for (String p : printers) {
            try {
                s = Ipp.connect(p);
                break;
            } catch (IOException e) {
                // try the next address
            }
        }
        if (s == null) {
            app.runOnUiThread(() -> window(page, name));
            return;
        }
        // From here on never fall back to the window: the page could come out twice.
        try (Socket q = s) {
            int status = Ipp.send(q, Ipp.PRINT_JOB, name, letter(page));
            done.accept(status < 0x100);
        } catch (IOException e) {
            done.accept(false);
        }
    }

    /** The picture on the printable part of a Letter page, turned if it is wider than high. */
    private static byte[] letter(Bitmap page) {
        int w = 2448, h = 3198; // 300 dots per inch
        Bitmap b = Bitmap.createBitmap(w, h, Bitmap.Config.RGB_565);
        Canvas c = new Canvas(b);
        c.drawColor(0xFFFFFFFF);
        Matrix m = new Matrix();
        m.postTranslate(-page.getWidth() / 2f, -page.getHeight() / 2f);
        boolean turn = page.getWidth() > page.getHeight();
        if (turn) m.postRotate(90);
        float k = Math.min(w / (float) (turn ? page.getHeight() : page.getWidth()), h / (float) (turn ? page.getWidth() : page.getHeight()));
        m.postScale(k, k);
        m.postTranslate(w / 2f, h / 2f);
        c.drawBitmap(page, m, new Paint(Paint.FILTER_BITMAP_FLAG));
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        b.compress(Bitmap.CompressFormat.JPEG, 92, out);
        b.recycle();
        return out.toByteArray();
    }

    /** Android's print window. */
    private void window(Bitmap page, String name) {
        PrintAttributes how = new PrintAttributes.Builder()
                .setMediaSize(page.getWidth() > page.getHeight() ? PrintAttributes.MediaSize.UNKNOWN_LANDSCAPE : PrintAttributes.MediaSize.UNKNOWN_PORTRAIT)
                .setColorMode(PrintAttributes.COLOR_MODE_MONOCHROME).build();
        ((PrintManager) app.getSystemService(Context.PRINT_SERVICE)).print(name, new PrintDocumentAdapter() {
            private PrintAttributes paper;

            @Override
            public void onLayout(PrintAttributes old, PrintAttributes now, CancellationSignal stop, LayoutResultCallback back, Bundle extras) {
                paper = now;
                back.onLayoutFinished(new PrintDocumentInfo.Builder(name + ".pdf").setContentType(PrintDocumentInfo.CONTENT_TYPE_PHOTO).setPageCount(1).build(), !now.equals(old));
            }

            @Override
            public void onWrite(PageRange[] pages, ParcelFileDescriptor to, CancellationSignal stop, WriteResultCallback back) {
                PrintedPdfDocument pdf = new PrintedPdfDocument(app, paper);
                try (FileOutputStream out = new FileOutputStream(to.getFileDescriptor())) {
                    PdfDocument.Page p = pdf.startPage(1);
                    Rect r = p.getInfo().getContentRect();
                    float k = Math.min(r.width() / (float) page.getWidth(), r.height() / (float) page.getHeight()), w = page.getWidth() * k, h = page.getHeight() * k;
                    float x = r.left + (r.width() - w) / 2, y = r.top + (r.height() - h) / 2;
                    p.getCanvas().drawBitmap(page, null, new RectF(x, y, x + w, y + h), new Paint(Paint.FILTER_BITMAP_FLAG));
                    pdf.finishPage(p);
                    pdf.writeTo(out);
                    back.onWriteFinished(new PageRange[]{PageRange.ALL_PAGES});
                } catch (IOException e) {
                    back.onWriteFailed(null);
                } finally {
                    pdf.close();
                }
            }
        }, how);
    }
}
