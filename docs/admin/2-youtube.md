# 2. YouTube

YouTube is already connected. Use this guide only to connect again or to change the channel.

## Connect or reconnect

1. Sign in at <https://farukhkhan.com/admin> and open **Platforms**.
2. On the YouTube card press **Connect YouTube** (or **Reconnect YouTube**).
3. Choose the Google account that owns the channel and allow access.
4. You come back to the Platforms page. Press **Check connection**. It should say *Working* and show the channel name.

You do not copy any key: the website saves the connection itself.

## Change to another channel

Do the same steps and choose the other Google account. New videos go to the new channel. Old videos stay where they are.

## If it stops working

Press **Reconnect YouTube**. According to Google, a connection ends when:

- access was removed in the Google account;
- it was not used for 6 months;
- the Google Cloud app is still in **Testing**: then it ends after 7 days. Set it to **In production**
  (Google Cloud → OAuth consent screen).

## Only if you use a new Google Cloud project (needs a developer)

1. In Google Cloud, enable **YouTube Data API v3** and create an OAuth client of type **Web application**.
2. Add this redirect address: `https://farukhkhan.com/api/admin/youtube/callback`
3. Put the client ID and client secret in Sanity → Admin settings → **YouTube**, press **Publish**, then connect as above.
