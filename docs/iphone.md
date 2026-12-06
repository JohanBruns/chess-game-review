# Game Review on iPhone and iPad

Game Review isn't in the App Store, and you don't need it to be. You put the website on your Home
Screen once, and from then on it works like any other app: its own icon, full screen, no browser
bar.

Everything on this page works the same way on iPhone and iPad.

## 1. Put Game Review on your Home Screen

1. Open **Safari** (it has to be Safari) and go to
   [chess-game-review-drab.vercel.app](https://chess-game-review-drab.vercel.app).
2. Tap the **Share** button (the square with the arrow pointing up). On iPhone it's at the
   bottom of the screen, on iPad at the top right.
3. Scroll down a little and tap **Add to Home Screen**.
4. If you see the switch **Open as Web App**, leave it on. Tap **Add**.
5. Open Game Review from the new icon and type in your chess.com username. You only do this once.

That's all. You can now use Game Review from your Home Screen.

## 2. Analyze a game

**Just open the app.** It fetches your newest chess.com game and analyzes it by itself. The same
happens when you come back to the app after playing a game. If a new game turns up while the app
is open, a small banner appears: *New game vs. … – Analyze*. Tap it.

Other ways to pick a game:

- **Analyze last game** fetches your newest game. Right after a game it can take a few minutes
  until chess.com lists it. The line below the buttons shows which game was loaded, so you can
  tell whether it's still the one before.
- **Paste link** is the fastest way for a game you've just finished. In the chess.com app tap
  **Share** → **Copy**, switch to Game Review, tap **Paste link** and allow pasting when asked.
- **Recent Games ▾** lets you choose from your last 20 games.

Don't want your newest game to open on its own? Tap the gear icon (**Settings**) and turn off
**Open my newest game on start**.

Good to know: the Home Screen app and Safari don't share anything. Your settings, your username
and games you've already analyzed stay in whichever one you used.

## 3. Optional: an "Analyze game" button in the chess.com app

With this, you finish a game in the chess.com app, tap **Share** → **Analyze game**, and a
notification pops up. Tap it, and the game opens in Game Review.

Why the detour through a notification? Apple doesn't let the chess.com app open Game Review
directly. A notification is the only way in.

Setting it up takes about five minutes. You need Apple's **Shortcuts** app. It comes with every
iPhone and iPad; if you've deleted it, you can get it back for free from the App Store.

**In Game Review:**

1. Tap the gear icon (**Settings**) → **Share from chess.com** → **Enable notifications**, and
   tap **Allow** when asked.
2. Tap **Test**. A test notification should appear within a few seconds.
3. Tap **Copy Shortcut link**. Keep this link to yourself: anyone who has it can send
   notifications to your device.

**In the Shortcuts app:**

4. Tap **+** to make a new shortcut and call it something like *Analyze game*.
5. Tap the **ⓘ** symbol and turn on **Show in Share Sheet**. Below that, keep **Text** and
   **URLs** ticked.
6. At the top there's now a block that says *Receive … from Share Sheet*. Tap *If there's no
   input* and choose **Get Clipboard**. That way the shortcut also works with a copied link.
7. Add the action **URL Encode**. As its input, choose *Shortcut Input*.
8. Add the action **Text**. Paste the link you copied in step 3 into it. Right after the link,
   with no space in between, add the variable *URL Encoded Text*.
9. Add the action **Get Contents of URL**. As its input, choose the *Text* from step 8.

Done! Try it: finish a game in the chess.com app → **Share** → **Analyze game** → tap the
notification.

**If something doesn't work:**

- **"Analyze game" isn't in the Share list:** swipe the row of app icons all the way to the
  right, tap **More** (or **Edit Actions**) and add it.
- **You missed the notification:** no problem. The game waits for 15 minutes; just open Game
  Review from its icon.
- **Notifications stopped coming:** tap **Test** in the settings, it tells you what's wrong.
  Usually it helps to tap **Turn off**, switch it back on, and put the new link into the
  shortcut (step 8).
- **You set up the older Safari version of the shortcut before:** replace the link in its
  **Text** action, and swap its last action for **Get Contents of URL**.

### Simpler version without notifications

If you'd rather skip notifications, you can leave out steps 1–3. In step 8, type
`https://chess-game-review-drab.vercel.app/?share=` instead of the copied link (again followed
directly by *URL Encoded Text*). In step 9, use **Open URLs** instead of *Get Contents of URL*.
The game then opens in Safari instead of the Home Screen app.

---

<details>
<summary>For developers: how it works under the hood</summary>

### Share → notification → app

iOS never routes links or Shortcuts into a Home Screen web app, and web apps can't register in the
share sheet. Only a tap on a web push notification can open one, so that's the route.

The app makes a push subscription and its own VAPID key pair on the device
(`src/lib/sharePush.ts`) and packs them into the token in the link, so the server needs no
secret and no database. `api/share-push.ts` encrypts and sends the push, and only to known push
services. `public/sw.js` parks the game in Cache Storage for 15 minutes and shows the
notification, and the app picks the game up when it comes to the front.

### Newest game on start

With **Open my newest game on start** on, the app loads the newest game from chess.com's public
archive when it starts and when it comes back after at least a minute in the background. For five
minutes after each opening it keeps checking for a game the archive lists later and offers it in
the banner.

### How a shared game gets loaded

When you tap *Share* on a game, the chess.com app hands out a sentence with a link, e.g.

```
Schauen Sie sich dieses #Schachspiel an: jojo2go gegen RiCk_Prime_C137 - https://www.chess.com/game/185820408402
```

The app accepts that text from *Paste link*, as `?share=<text>`, or pasted into *PGN*, and
resolves it to a PGN (`src/lib/chesscom.ts`):

1. `/api/chesscom-game?id=…` — a small Vercel function (`api/chesscom-game.ts`) that relays
   chess.com's callback endpoint. It has the game the moment it ends. The browser can't call
   chess.com there directly (no CORS).
2. Fallback: the official public API — the monthly archives of the two players named in the
   share text (and your saved username). Can lag a few minutes behind a just-finished game.

`?pgn=`, `?username=` and `?autofetch=1` keep working as before.

</details>
