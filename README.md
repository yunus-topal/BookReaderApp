# Book Reader

An Android app for learning German by reading: open an EPUB, long-press a word or phrase to see its
translation, and save it to your own word list. You can also type in a word or phrase that isn't from a
book.

[Download the latest version](https://github.com/yunus-topal/BookReaderApp/releases/latest). To
translate, you need an access code from the person who runs the server.

- [`mobile/`](mobile): the app, built with Expo. Its README explains how to test changes and
  publish a release.
- [`server/`](server): the small Cloudflare Worker that translates through DeepL. Its README
  explains how to set it up and give people access.
