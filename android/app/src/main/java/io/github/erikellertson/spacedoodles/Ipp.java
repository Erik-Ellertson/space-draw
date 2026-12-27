package io.github.erikellertson.spacedoodles;

import java.io.ByteArrayOutputStream;
import java.io.DataInputStream;
import java.io.DataOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.nio.charset.StandardCharsets;

/** Sends one page to a printer at home with the Internet Printing Protocol (RFC 8010), which every AirPrint or Mopria printer speaks. */
final class Ipp {
    static final int PRINT_JOB = 0x0002;
    /** Asks the printer whether it would take the job. Prints nothing. */
    static final int VALIDATE_JOB = 0x0004;

    private Ipp() {
    }

    /** address: host or host:port. Throws when nobody answers there: then nothing has been sent. */
    static Socket connect(String address) throws IOException {
        int c = address.lastIndexOf(':');
        Socket s = new Socket();
        try {
            s.connect(new InetSocketAddress(c > 0 ? address.substring(0, c) : address, c > 0 ? Integer.parseInt(address.substring(c + 1)) : 631), 3000);
            s.setSoTimeout(30000);
            return s;
        } catch (IOException | RuntimeException e) {
            s.close();
            throw new IOException(e);
        }
    }

    /** One black and white, one-sided Letter page. Returns the printer's status; below 0x100 means it took the job. */
    static int send(Socket s, int operation, String jobName, byte[] jpeg) throws IOException {
        String host = s.getInetAddress().getHostAddress() + ":" + s.getPort();
        ByteArrayOutputStream b = new ByteArrayOutputStream();
        DataOutputStream d = new DataOutputStream(b);
        d.writeShort(0x0200);
        d.writeShort(operation);
        d.writeInt(1);
        d.writeByte(1); // operation attributes
        attr(d, 0x47, "attributes-charset", "utf-8");
        attr(d, 0x48, "attributes-natural-language", "en");
        attr(d, 0x45, "printer-uri", "ipp://" + host + "/ipp/print");
        attr(d, 0x42, "requesting-user-name", "Scribble Space");
        attr(d, 0x42, "job-name", jobName);
        attr(d, 0x49, "document-format", "image/jpeg");
        d.writeByte(2); // job attributes
        attr(d, 0x44, "media", "na_letter_8.5x11in");
        attr(d, 0x44, "print-color-mode", "monochrome");
        attr(d, 0x44, "print-scaling", "fit");
        attr(d, 0x44, "sides", "one-sided");
        d.writeByte(3);
        byte[] head = b.toByteArray();
        int size = head.length + (operation == PRINT_JOB ? jpeg.length : 0);

        OutputStream out = s.getOutputStream();
        out.write(("POST /ipp/print HTTP/1.1\r\nHost: " + host + "\r\nContent-Type: application/ipp\r\nContent-Length: " + size + "\r\nConnection: close\r\n\r\n").getBytes(StandardCharsets.US_ASCII));
        out.write(head);
        if (operation == PRINT_JOB) out.write(jpeg);
        out.flush();

        InputStream in = s.getInputStream();
        while (true) {
            String status = line(in);
            boolean chunked = false;
            for (String l = line(in); !l.isEmpty(); l = line(in)) if (l.toLowerCase().matches("transfer-encoding:.*chunked.*")) chunked = true;
            if (status.contains(" 100 ")) continue; // "go on": the real answer follows
            if (!status.contains(" 200 ")) throw new IOException(status);
            if (chunked) line(in);
            DataInputStream r = new DataInputStream(in);
            r.readUnsignedShort(); // version
            return r.readUnsignedShort();
        }
    }

    private static void attr(DataOutputStream d, int type, String name, String value) throws IOException {
        byte[] n = name.getBytes(StandardCharsets.UTF_8), v = value.getBytes(StandardCharsets.UTF_8);
        d.writeByte(type);
        d.writeShort(n.length);
        d.write(n);
        d.writeShort(v.length);
        d.write(v);
    }

    private static String line(InputStream in) throws IOException {
        StringBuilder s = new StringBuilder();
        for (int c = in.read(); c != '\n'; c = in.read()) {
            if (c < 0) throw new IOException("the printer hung up");
            if (c != '\r') s.append((char) c);
        }
        return s.toString();
    }
}
