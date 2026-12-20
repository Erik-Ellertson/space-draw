# Methods called from JavaScript must keep their names.
-keepclassmembers class io.github.erikellertson.spacedoodles.MainActivity$Bridge {
    @android.webkit.JavascriptInterface <methods>;
}
