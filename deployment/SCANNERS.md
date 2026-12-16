# Hardware gate scanners

MyVila supports scanners that send decoded barcode text as keyboard input. The connected
CECON CE01YK-HND was observed as `DECODER-KEYBOARD`, USB VID `1d82`, PID `5ca0`.
A physical test received `MV2345` followed by Enter in 14 ms (maximum inter-key gap 4 ms).

## Guard workflow

1. Connect the scanner to the gate computer and sign in as a guard or manager in the
   same estate as the visitor.
2. Open **Gate control → Hardware scanner**. The browser remembers the selected mode
   for this station. Camera and manual code remain available.
3. Select **Ready to scan** if necessary. Keep this browser tab active and the scanner
   input focused. Scan the visitor's entry QR on arrival, or exit QR when leaving.
4. Wait for MyVila's access result before the next guest. The scanner's beep confirms
   decoding; only the server's result confirms gate access. Verification requires internet.
5. To intentionally recheck the same pass, select **Scan again** and scan it again.
   Duplicate scans are otherwise ignored, preserving the previous result.

Use **Pause scanner** when leaving the gate station. Scans during verification are
not queued; wait until ready and scan again. An invalid, overly long, or partial barcode
cannot be verified by taking its first six characters. Enter completes the scan; Tab
is also accepted when a frame is present. No timing-based automatic submission is used.

## Connection and device control

“Scanner input ready” describes the focused browser input. Keyboard mode cannot
identify which physical keyboard supplied a scan or reliably detect scanner unplugging.
It needs no WebHID permission or raw-device access rule. The app does not change the
scanner's trigger, buzzer, LEDs, interface mode, or firmware settings.

This unit also advertises vendor HID input/output reports, but the command protocol
is unverified. The original browser test reported WebHID unavailable, and Linux raw
HID nodes were not accessible to the desktop user. Direct HID control remains a separate
manufacturer-supported integration; do not send guessed commands or run Chrome as root.

## Verification

- `node review/hardware-scanner.test.mjs` tests full-frame parsing, callback wiring,
  fallback modes, and camera cooldown recovery.
- `review/hardware-scanner-browser.mjs` bundles the actual scanner component into an
  isolated local harness and runs nine browser acceptance checks. It never contacts Supabase.
  Install Playwright separately and provide its module path if it is not installed locally:

  ```sh
  PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs node review/hardware-scanner-browser.mjs
  ```

  `CHROME_PATH` optionally selects the browser executable; the Linux default is
  `/usr/bin/google-chrome`. Tests cover Enter framing, duplicates/rescan, oversized
  input, concurrent scans, verification errors, denial, focus/dialogs, pause/offline,
  and clearing partial frames on blur.

Before rolling out another gate station, test a valid phone-screen pass and printed
pass, expired/wrong-estate passes, entry then exit, network recovery, and scanner
unplug/replug. Use isolated test passes; `MV2345` is only the local hardware-test QR,
not a production gate pass.
