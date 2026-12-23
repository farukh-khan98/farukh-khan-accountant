# 1. Admin login

You sign in at <https://farukhkhan.com/admin> with an **email and a password**. Both are set in one place: Sanity.

## Set or change the email or password

1. Open [Admin settings in Sanity](https://farukh-khan-accountant.sanity.studio/structure/admin.settings) and log in to Sanity.
2. Open the **Login** tab.
3. **Login email**: type the email you want to sign in with.
4. **New password**: type a new password. Use at least 12 characters, and one you use nowhere else.
5. Press **Publish**.
6. Sign in at `farukhkhan.com/admin` with the new details.

Good to know:

- The change works at once. Every device that was signed in is signed out, usually within 10 seconds.
- **The password box empties itself within about 5 minutes. This is normal.** The website has replaced your password with a
  scrambled copy that nobody can read. Your password still works. "Password last changed" shows the date.
- To change only the email, leave the password box empty.

## Forgot the password

Nobody can look it up, not even in Sanity. Press **Reset it in Sanity** on the login page and set a new one with the steps above.

## Messages you may see

| Message | What to do |
| --- | --- |
| Wrong email or password | One of the two is wrong. For safety the page does not say which. |
| Too many attempts | Wait 15 minutes, then try again. |
| Could not check your login right now | Sanity did not answer. Try again in a minute. |
| No login email is set yet (yellow box after signing in) | Add the login email in Sanity. Until then the password alone is enough. |

## How safe is it?

- The password is stored only as a scrambled copy, tied to a secret key that lives on Cloudflare, not in Sanity.
- The public cannot see the Admin settings page. **People who can log in to the Sanity project can**: they can set a new
  password and read the social media keys. Give Sanity access only to people you trust, and turn on two-step login for them.
- A new password can be read in Sanity until the website scrambles it (about 5 minutes), and Sanity's own version history
  can show it for longer: 3 days on Sanity's free plan, 90 days on Growth.
- After 6 wrong attempts the login pauses for 15 minutes. A sign-in lasts 7 days.
- There is no code by SMS or app, so a strong password matters.
