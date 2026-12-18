# Merchant inquiry delivery

The site sends inquiries by HTTPS POST to an Atar-owned Google Apps Script web app. The script validates submissions, checks for spam and duplicate requests, and uses Google Mail to deliver inquiries to `parham@atarrobotics.com`. The message includes the merchant's work email as the reply-to address.

1. Copy `Code.gs` into a standalone Apps Script project owned by an Atar Google account.
2. Deploy it as a web app that executes as the deploying account and allows access by anyone. Authorize the Google Mail permission in the Apps Script editor. [Google Apps Script web app deployment](https://developers.google.com/apps-script/guides/web)
3. Set `data-inquiry-endpoint` in `index.html` to the web app's published `/exec` URL. The contact section offers direct email while this value is empty.
4. Open the site while signed out of Google and send a clearly labelled test inquiry. Check the confirmation page and verify that the message arrives with the correct reply-to address.
