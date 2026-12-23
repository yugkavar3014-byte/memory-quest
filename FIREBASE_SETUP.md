# Turn on login and cloud saves

About 10 minutes, free, and no card needed. You need a Google account and a
computer. Menu names on the Firebase website may change a little over time.

## 1. Create the project

1. Open <https://console.firebase.google.com> and create a project.
2. Name it `memory-quest`. You can turn Google Analytics off.
3. Stay on the free **Spark** plan. Don't add a payment card.

## 2. Turn on Google login

1. In the left menu open **Security**, then **Authentication**, and press **Get started**.
2. On the **Sign-in method** tab choose **Google**, switch it on, pick your email as the support email, and save.
3. Leave **Anonymous** off. Guests in this game don't need an account.

## 3. Create the database

1. In the left menu open **Databases & Storage**, then **Firestore**, and press **Create database**.
2. Choose **Standard edition** and keep the name `(default)`.
3. Choose the location nearest your players. For India that is `asia-south1` (Mumbai).
   **This can never be changed later.**
4. Choose **Production mode**, then **Create**.

## 4. Add the safety rules

These decide who can read and change what. Without them nothing works, and
wrong ones could expose players' data.

1. In Firestore open the **Rules** tab.
2. Delete everything there and paste the whole of [`firestore.rules`](firestore.rules).
3. Press **Publish**.

## 5. Get the settings for the game

1. Press the gear next to **Project Overview**, then **Project settings**.
2. Under **Your apps** press the web icon `</>`, name it `Memory Quest`, and register it.
   You don't need Firebase Hosting for this step.
3. You will see a block that starts with `const firebaseConfig = {`. Copy it and
   send it to Claude, or paste the values into `PROJECT` in `src/cloud-config.ts`.

These settings are not secret: every website that uses Firebase shows them.
**Never** share a *service account key* or a *private key* file. The game doesn't need one.

## 6. Give the game a web address

Google login needs a real web address, and so do challenge links. Once it has
one, add it in **Authentication**, **Settings**, **Authorized domains**, and
put it in `SITE_URL` in `src/cloud-config.ts`.

## Later: Facebook login

Facebook needs its own app at <https://developers.facebook.com>, a privacy
policy page, and usually a review before the public can use it. The button is
already built: switch on `FACEBOOK_LOGIN` in `src/cloud-config.ts` when it's ready.

## What the free plan allows

20,000 saves and 50,000 reads a day. That is plenty for the first few thousand
players. If the limit is reached, the game keeps working and saves on the
device until the next day.
