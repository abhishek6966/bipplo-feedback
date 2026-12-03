# Bipplo Uninstall Feedback — GitHub Pages

**Deploy the website files in this ZIP’s top level to the ROOT of your `bipplo-feedback` GitHub repository.**

Site files: `index.html`, `style.css`, `survey.js`, `config.js`, `.nojekyll`, and `assets/`.

The Google Apps Script URL is already configured in `config.js`:

`https://script.google.com/macros/s/AKfycbw0AyLrCxykkpDv-0QTRz2rOcfANBi17h0uPA2U4jVmXzhM0CRVyXLwlzt95rNOMeKq/exec`

**Do not upload `apps-script/` to a public repository.** `apps-script/Code.gs` is included solely for pasting into your private Google Apps Script project. Ensure the deployed `/exec` version matches this source.

For steps to configure and test, see `SETUP-GUIDE.md`. Google Forms setup is required if the script hasn't already been initialized.

This package has been checked for structure and syntax, but has not been live-tested against the external Google Apps Script deployment or Google Sheet.
