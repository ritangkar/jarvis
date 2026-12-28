# Known limitations and ideas for later

## Limitations

- **Not tried on real devices yet:** dictation, screen readers and pinch zoom. The owner has signed in on a laptop and a phone with the test page only. Tests use Chromium and WebKit on Linux and a stand-in for Google.
- Changes from another device appear on opening or within about two minutes, not at once.
- After a laptop locks, opening it again needs the internet.
- Dictation is the browser's own. Where it does not work, the button disappears and the keyboard's microphone can be used.
- `ritangkar.github.io` is shared with the owner's other sites. A fault in one of them could expose records saved on a device.
- Records are not encrypted separately from Google's own protection. Backup files are not encrypted.
- Jarvis can't know whether a downloaded backup was kept.
- An entry that never reached the cloud is lost with its device.
- Two different devices that are both offline can each log the same rent by hand. "Mark paid" on both makes one expense, typing it twice makes two.
- Some category colours look alike to colour-blind people, so every chart has labels and a table.
- The weekly letter and the brain dump follow fixed rules. They do not understand language.
- Food values are typical or estimated.
- After "Delete everything", a new start needs the security rules published once more, because Google gives a new user ID.

- **Bank statement files:** CSV only. Tried with invented files in the layout of Indian banks, not with a real one. Every line needs the owner's tick; likely doubles are flagged, not removed.
- **Clock check:** compares with Google only when an entry syncs, so a new start shows "Compared with Google when the next entry syncs" first.
- **Version 3 on real phones:** tested in Chromium and WebKit with invented records, not on a real phone.
- **Copies of documents** are limited to 200 KB each and 10 for each record. They are not encrypted separately. A backup file holds them.
- **Insights** need entries to compare: most need several weeks. They show what happened together, never why.
- **Categories of household costs** follow the built-in Home and Groceries categories and expenses marked as shared.
- **Expenses by traveller** are read from names in the notes of expenses.
- **Google's own figures** for reads and storage can't be read by the app. The System page shows counts and estimates made on the device.
- **The print button** uses the browser's own print page. On an iPhone "Copy" is the easier way.
- **Changes from another device** can be compared under Insights, System. Two people can't share a list or a chore.

## Ideas for later

- **Needed around year 4:** the laptop loads only recent years. At about 25,000 records two laptop sign-ins a day would use up the free reads. Settings shows the estimate and warns from 15,000 records. Every record already carries the day this needs.
- An own web address, separate from the other sites.
- Encrypted backup files.
- Free placement of pictures with two fingers on the phone.
