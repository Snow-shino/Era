# Era for Android — Today

The existing Era website is unchanged. This optional Android package bundles its offline web assets in an **Era** tab and adds a native **Today** planner, **Routines** and **Inbox**. The widget is a genuine Android AppWidget, not a browser shortcut.

## Install and add the widget
1. Build the debug APK (or obtain it from the Android Today GitHub Actions artifact after a successful build).
2. Install it on an Android 8.0+ phone; Android 12+ supports the requested default grid size.
3. Open Era > Routines and add the recurring blocks you want; the optional starter template is editable. Set preferred time, duration, weekday selection and whether a task is a fixed commitment. The planner settings control end of day and transition buffers.
4. Long-press a blank area of your home screen, choose Widgets > Era, add the Today widget and drag its resize handles. It defaults to 4×5 where supported; Samsung and other launchers control the available grid. Expand to 4×6 if available. Compact layouts show fewer rows; tapping the header opens the full plan.
5. Tap a routine checkbox in the widget to mark/undo that day's task. Calendar blocks are read-only. Brain dump opens a quick text capture dialog; use the Inbox to revisit or archive it. Reset day moves unfinished flexible tasks from now onward without changing completed tasks or fixed commitments; unscheduled tasks remain visible in the app.

## Daily reminders
Routines > Daily reminders has three: morning activation (6:30 AM, Monday to Saturday), workout (5:00 PM, Monday to Saturday) and evening log (8:30 PM, every day). All are off until you switch them on, and each time can be changed. Android asks for notification permission the first time. Tapping one opens the Era tab. They use inexact alarms, so they can ring a few minutes late when the phone is asleep, and they are set again after a restart, an update or a time zone change.

## Google Calendar
Open Today > Connect calendar and grant the Android read-calendar permission. Era reads visible busy/tentative events from the Android Calendar Provider (including recurring occurrences); ensure Google Calendar account sync is enabled and the intended calendars are visible in the phone's calendar app. Other synced visible calendars are also included. No Google password, OAuth client, backend or calendar write permission is required. Free, declined and canceled events are ignored; all-day events are informational, not a full-day block. Refresh runs when Era opens, when the widget updates (Android may delay the nominal 30-minute interval), or manually via Refresh calendar. This is not a real-time or server-side integration. Revoking the permission clears the cached events during the next render/refresh.

No calendar events are created, deleted or moved. Calendar details stay on the device. A fixed routine overlapping a calendar event remains fixed; review the visible conflict in Today. Flexible appointments always avoid occupied slots and configured buffer; blocks that cannot fit go to Later. Resetting is an explicit action, not automatic changes to Google Calendar.

## Existing Era records
The web edition's browser origin and the new native app's WebView have separate local storage. Before switching, export an Era backup in your existing browser and import it from the native Era tab. The original site and its data remain unchanged. Android's system document picker handles legacy backup JSON import/export and CSV export. Offline assets are bundled; web updates are delivered by installing a new APK rather than the web service worker, and third-party image previews may be unavailable offline. The native Today plan and inbox are stored separately on the device and are not included in the legacy web backup.

## Development
Install JDK 17+, Android SDK Platform 35 and Gradle 8.9 (or open the android directory in Android Studio). Run:
```sh
node --test tests/*.cjs
sh android/tests/run.sh
cd android && gradle :app:assembleDebug :app:lintDebug
```
No third-party runtime libraries. The Gradle asset sync copies the original web files; it does not modify them.

## Device acceptance checklist
- Add widget; resize from compact to full-screen, rotate where supported and confirm text/controls remain reachable.
- Create weekday and weekend routines, fixed work/commute blocks, and flexible tasks. Confirm the focus, list and progress agree in app/widget.
- Check, undo, reset, restore usual times; reboot and ensure actions survive. Check that yesterday's widget action cannot change today's task.
- Create an overlapping recurring Google Calendar event, a free event, a declined event and an all-day event. Sync the phone and refresh Era; verify only appropriate timed busy events block flexible slots. Revoke permission and verify no calendar entries remain.
- Capture an inbox note; open Era, archive it. Test UI and data migration via an exported legacy backup and CSV export.
- Turn each reminder on, set it two minutes ahead, lock the phone and check it rings and opens Era. Restart the phone and check it still rings. Deny the permission and check the switch stays off.
- Test after midnight, timezone changes, and daylight-saving transition days.
- Test on the actual Samsung launcher and at enlarged font size. Widget update timing and appearance vary by launcher.

### Import a customized weekly plan
In Routines, select **Import weekly plan (JSON)**, then choose your private profile. This replaces recurring routines only after confirmation. Format: `{"version":1,"deadline":1320,"buffer":10,"routines":[{"id":"example","title":"Example task","days":31,"start":1080,"duration":30,"fixed":false,"priority":2,"latestEnd":1260}]}`. Days are a bitmask (Mon=1 through Sun=64); times are minutes after midnight. Priority 2 reserves slots before priority 1 and 0; latestEnd prevents a morning-only task from migrating to the evening. Long-press any routine checkbox in the Today app to skip it just for today (e.g. when traveling); the recurring plan is retained. All-day vacation events do not automatically suspend work routines; skip or edit them explicitly.

## Update without uninstalling

The first test build was signed with the CI runner's temporary debug key. A later independently signed debug APK may not be accepted as an update. Do not uninstall if you have important local data; back up your legacy Era records and retain your weekly plan JSON first. Existing Android planner settings/inbox were not exportable in v1.0, so uninstalling that build can lose them.

For normal future updates use **signed releases**, not the PR's debug builds:

1. On a trusted computer with JDK and GitHub CLI, authenticate with `gh auth login`, then run `powershell -ExecutionPolicy Bypass -File android/tools/setup-signing.ps1` from the repo. This creates and retains a private key in your user home directory and uploads it to the repo's encrypted Actions secrets. Do not commit the key or its password. Keep an offline backup of both. If you already have a key for Era, do not replace it.
2. After the release workflow is on main, run **Actions > Android signed release > Run workflow** on main. This workflow builds and verifies a signed APK and publishes a GitHub release tagged `android-v<versionCode>`. It is not enabled for untrusted pull requests.
3. Install the signed release once (the original debug build may require a one-time uninstall). Subsequent updates must retain application ID, use the same signing key, and increment versionCode before creating another release.
4. Era checks the repository's public latest release on launch once per day, and also offers **Today > ⋯ > Check for updates**. If a newer signed release exists, it offers the official APK download directly. Open the downloaded APK to update in place. Android asks for installation approval; the app never silently installs updates or bypasses signature validation. Native routine/inbox data remains local and is not sent to GitHub.

Debug artifacts are for development only. Do not use them interchangeably with signed production releases.
