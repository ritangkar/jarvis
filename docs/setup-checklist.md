# Set-up checklist

Done by the owner, with the set-up guide. No secret is ever typed into Jarvis, the repository or a chat.

| Step | State on 28 December 2026 | How it was checked |
|---|---|---|
| Firebase project on Spark, no billing account | Done, says the owner | Not visible from outside |
| Web app registered; five values saved as repository secrets | Done | The workflow finds all five by name; their form is right |
| Google sign-in switched on; `ritangkar.github.io` an authorised domain | Done | Asked Firebase with the public settings |
| Firestore database exists and is closed to strangers | Done | A request without sign-in is refused |
| Return address of the installed app, `https://ritangkar.github.io/jarvis/` | Done | Google opens its sign-in page |
| Return address of the browser window, `https://PROJECT-ID.firebaseapp.com/__/auth/handler` | Done | Google opens its sign-in page |
| Part C: security rules with the owner's ID published | Done, says the owner | The test page says "Connected" only when the rules let the owner in |
| Google sign-in tried on Android, iPhone and laptop | Works on laptop and mobile, says the owner. Which phones, and from the icon, still to be confirmed | |

The workflow job "Live page and real settings" repeats these checks on every push to `build`.

**After any change to `schema.json` or the rules template:** publish the new rules first (Settings shows them under set-up), then release the app.
