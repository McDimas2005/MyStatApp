#!/usr/bin/env bash
set -euo pipefail

preview="$RUNNER_TEMP/widget-preview"
package=com.dimascorp.mystat
test_package=com.dimascorp.widgetpreview
mkdir -p "$preview/classes" "$preview/dex" "$preview/screens"
tools="$ANDROID_HOME/build-tools/36.0.0"
android_jar="$ANDROID_HOME/platforms/android-36/android.jar"
if [[ ! -x "$tools/aapt2" || ! -f "$android_jar" ]]; then
    "$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager" 'build-tools;36.0.0' 'platforms;android-36'
fi

cat > "$preview/AndroidManifest.xml" <<'MANIFEST'
<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="com.dimascorp.widgetpreview">
    <uses-sdk android:minSdkVersion="35" android:targetSdkVersion="35" />
    <queries><package android:name="com.dimascorp.mystat" /></queries>
    <application android:theme="@android:style/Theme.Material.NoActionBar" android:label="Widget verification">
        <activity android:name=".PreviewActivity" android:exported="true" />
    </application>
</manifest>
MANIFEST
javac --release 17 -cp "$android_jar" -d "$preview/classes" tools/android-widget-preview/PreviewActivity.java
jar --create --file "$preview/classes.jar" -C "$preview/classes" .
"$tools/d8" --min-api 35 --lib "$android_jar" --output "$preview/dex" "$preview/classes.jar"
"$tools/aapt2" link -I "$android_jar" --manifest "$preview/AndroidManifest.xml" -o "$preview/unsigned.apk"
(cd "$preview/dex" && zip -q "$preview/unsigned.apk" classes.dex)
"$tools/zipalign" 4 "$preview/unsigned.apk" "$preview/aligned.apk"
"$tools/apksigner" sign --ks android/app/debug.keystore --ks-key-alias androiddebugkey --ks-pass pass:android \
    --out "$preview/widget-preview.apk" "$preview/aligned.apk"

adb install updated/MyStatApp-1.1-Widgets*.apk
adb shell am start -W -n "$package/.MainActivity"
sleep 4
adb shell input keyevent KEYCODE_HOME
adb root
adb wait-for-device
seeded=false
if adb shell id | grep -q 'uid=0'; then
    adb shell am kill "$package"
    sleep 1
    pid=$(adb shell pidof "$package" | tr -d '\r' || true)
    if [[ "$pid" =~ ^[0-9]+$ ]]; then
        adb shell kill -9 "$pid"
    fi
    month=$(adb shell date +%Y-%m | tr -d '\r')
    uid=$(adb shell pm list packages -U "$package" | sed -n 's/^package:com\.dimascorp\.mystat uid:\([0-9][0-9]*\).*$/\1/p' | tr -d '\r')
    test -n "$uid"
    python3 - "$preview" "$month" <<'PY'
import json
import sys
from pathlib import Path
from xml.etree.ElementTree import Element, ElementTree, SubElement

directory = Path(sys.argv[1])
def preference(filename, values):
    root = Element("map")
    for key, value in values.items():
        SubElement(root, "string", name=key).text = json.dumps(value)
    ElementTree(root).write(directory / filename, encoding="utf-8", xml_declaration=True)

cores = [
    ("social", "Social", "SOC", "#22c55e", 780),
    ("intelligence", "Intelligence", "INT", "#3b82f6", 920),
    ("spiritual", "Spiritual", "SPI", "#8b5cf6", 680),
    ("health", "Health", "HEA", "#f97316", 810),
    ("selfcontrol", "Self-Control", "SEL", "#ec4899", 810),
]
preference("my_stat_widget.xml", {"widget_payload": {
    "totalScore": 4000, "averageScore": 800, "averageScoreTarget": 1000,
    "totalScoreLabel": "4,000", "averageScoreLabel": "800", "compactNumbers": False,
    "cores": [{"id": "core-" + key, "name": name, "label": label, "color": color, "totalScore": score}
              for key, name, label, color, score in cores],
}})
preference("my_finance_widgets.xml", {
    "savings": {"goals": 3, "ready": 1, "saved": "Rp 1.850.000"},
    "budget": {sys.argv[2]: {"projected": "Rp 850.000", "actual": "Rp 1.250.000",
                              "received": "Rp 3.000.000", "paid": "Rp 1.750.000"}},
})
PY
    prefs="/data/user/0/$package/shared_prefs"
    adb shell mkdir -p "$prefs"
    for name in my_stat_widget my_finance_widgets; do
        adb push "$preview/$name.xml" "$prefs/$name.xml"
        adb shell chown "$uid:$uid" "$prefs/$name.xml"
        adb shell chmod 660 "$prefs/$name.xml"
    done
    adb shell chown "$uid:$uid" "$prefs"
    adb shell restorecon -R "$prefs"
    seeded=true
fi

adb install "$preview/widget-preview.apk"
adb shell wm size 1080x2000
adb shell wm density 400
# Approve the test launcher through Android's widget binding dialog.
adb shell am start -W -n "$test_package/.PreviewActivity" --ei page 1 --ez seeded "$seeded"
python3 - <<'BIND'
import re
import subprocess
import time
import xml.etree.ElementTree as ET

def adb(*arguments):
    return subprocess.check_output(["adb", *arguments], text=True, timeout=30)

def snapshot():
    adb("shell", "uiautomator", "dump", "/sdcard/widget-bind.xml")
    return ET.fromstring(adb("exec-out", "cat", "/sdcard/widget-bind.xml")).iter("node")

def tap(node):
    left, top, right, bottom = map(int, re.findall(r"\d+", node.attrib["bounds"]))
    adb("shell", "input", "tap", str((left + right) // 2), str((top + bottom) // 2))

last = []
for _ in range(12):
    if "Rendered page 1:" in adb("logcat", "-d", "-s", "MyStatWidgetPreview"):
        break
    try:
        nodes = list(snapshot())
        last = [node.get("text") for node in nodes if node.get("text")]
        for node in nodes:
            if "always allow" in node.get("text", "").lower() and node.get("checked") != "true":
                tap(node)
                break
        for node in nodes:
            if node.get("text", "").lower() in {"create", "allow", "add", "create widget", "add widget"}:
                tap(node)
                break
    except (subprocess.SubprocessError, ET.ParseError):
        pass
    time.sleep(1)
else:
    print("Android widget binding dialog reported:", last)
    print(adb("logcat", "-d", "-s", "MyStatWidgetPreview", "AndroidRuntime"))
    raise SystemExit("Android did not render the first widget page after binding.")
BIND
for page in 1 2 3; do
    adb logcat -c
    adb shell am force-stop "$test_package"
    adb shell am start -W -n "$test_package/.PreviewActivity" --ei page "$page" --ez seeded "$seeded"
    ready=0
    for attempt in $(seq 1 18); do
        adb logcat -d -s MyStatWidgetPreview AndroidRuntime > "$preview/view.log"
        if grep -F "Rendered page $page:" "$preview/view.log"; then
            ready=1
            break
        fi
        sleep 1
    done
    if [[ "$ready" != 1 ]]; then
        cat "$preview/view.log"
        exit 1
    fi
    sleep 1
    adb exec-out screencap -p > "$preview/screens/page-$page.png"
done

for page in 1 2; do
    adb logcat -c
    adb shell am force-stop "$test_package"
    adb shell am start -W -n "$test_package/.PreviewActivity" --ei page "$page"
    touch_point=""
    for attempt in $(seq 1 15); do
        touch_point=$(adb logcat -d -s MyStatWidgetPreview | sed -n 's/.*Quick Log tap: //p' | tail -1 | tr -d '\r')
        if [[ "$touch_point" =~ ^[0-9]+[[:space:]][0-9]+$ ]]; then
            break
        fi
        sleep 1
    done
    if [[ ! "$touch_point" =~ ^[0-9]+[[:space:]][0-9]+$ ]]; then
        adb logcat -d -s MyStatWidgetPreview AndroidRuntime
        exit 1
    fi
    read -r button_x button_y <<< "$touch_point"
    adb shell input tap "$button_x" "$button_y"
    opened=0
    for attempt in $(seq 1 10); do
        adb shell uiautomator dump /sdcard/widget-quick-log.xml >/dev/null || true
        adb exec-out cat /sdcard/widget-quick-log.xml > "$preview/quick-log.xml" || true
        if grep -qiE 'text="Quick Log"|text="No habits to log yet"' "$preview/quick-log.xml"; then
            adb shell dumpsys activity activities > "$preview/activities.txt"
            if grep -E 'topResumedActivity.*com.dimascorp.mystat|mResumedActivity.*com.dimascorp.mystat' "$preview/activities.txt"; then
                echo "Quick Log opened in MyStatApp from widget page $page."
                opened=1
                break
            fi
        fi
        sleep 1
    done
    if [[ "$opened" != 1 ]]; then
        python3 - "$preview/quick-log.xml" <<'UI'
import sys
from xml.etree import ElementTree
root = ElementTree.parse(sys.argv[1])
print("Foreground labels:", [node.get("text") for node in root.iter("node") if node.get("text")])
UI
        adb logcat -d -s MyStatWidgetPreview ActivityTaskManager AndroidRuntime | grep -E 'MyStatWidgetPreview|com.dimascorp' | tail -30
        exit 1
    fi
done
