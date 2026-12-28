# Add TOTP 2FA to Passport.js sign-in with Express

Check a six-digit authenticator code after an OpenID Connect (OIDC) callback. Create the Passport.js login session only after TOTP verification succeeds.

OAuth 2.0 delegates access. OIDC adds identity verification. Your Passport strategy handles the provider flow. otp-io checks a separate factor enrolled with your application.

## Enroll an authenticator

After fresh authentication, [pair the device](google-authenticator.md) over HTTPS. Encrypt a unique pending key per account, bind it to the setup session and expire it. Show the QR locally with `Cache-Control: no-store`. Keep secrets and codes out of logs and page URLs.

```js
import { TOTP, generateKey, exportKey, importKey } from "otp-io";

export function beginEnrollment(label) {
  const secret = generateKey();
  return {
    base32: exportKey(secret),
    uri: new TOTP({ secret }).getUri(label, "Example")
  };
}

export async function check(base32, code) {
  if (typeof code !== "string" || !/^[0-9]{6}$/.test(code)) return null;
  return new TOTP({ secret: importKey(base32) }).verify(code);
}
```

Call `check` with the stored key and first code. On a match, activate the key and save `match.counter` together. Issue single-use recovery codes. Require the existing factor or verified recovery before replacement.

## Keep the callback session pending

Combine the JavaScript blocks in one ES module. Use Express 5, Passport 0.7, express-session and otp-io 2. Configure your `oidc` strategy to validate state, nonce and ID tokens. Map issuer and subject to a local user ID.

```js
import express from "express";
import session from "express-session";

export function mount(app, passport, { store, secret, users, ...services }) {
  app.use(session({
    store, secret, resave: false, saveUninitialized: false,
    cookie: { secure: true, httpOnly: true, sameSite: "lax", maxAge: 3600000 }
  }));
  app.use(passport.initialize());
  app.use(passport.session());
  passport.serializeUser((user, done) => done(null, user.id));
  passport.deserializeUser((id, done) => {
    users.findActive(id).then(user => done(null, user || false), done);
  });

  app.get("/auth/callback",
    passport.authenticate("oidc", { assignProperty: "candidate", session: false }),
    (req, res, next) => {
      req.session.regenerate(err => {
        if (err) return next(err);
        req.session.pending = {
          id: req.candidate.id,
          until: Date.now() + 5 * 60_000
        };
        req.session.save(err => err ? next(err) : res.redirect("/2fa"));
      });
    }
  );

  app.post("/2fa", express.urlencoded({ extended: false, limit: "2kb" }),
    services.csrf, services.limit, finish(users, services));

  app.get("/account", (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    res.json({ id: req.user.id });
  });
}
```

Use a shared server-side [session store](https://expressjs.com/en/resources/middleware/session/) and a random signing secret of at least 32 bytes. This cookie assumes HTTPS and a top-level GET callback. `assignProperty` keeps the candidate separate from `req.user`. Apply the same check to every login path.

Serve a form at `GET /2fa` with a text field named `code` to preserve leading zeros. POST it with a CSRF token. Supply middleware to validate the token and limit attempts by pending account and IP, including during enrollment.

## Reject reused codes

Load one active credential per user. Supply a PostgreSQL client and a function that decrypts its Base32 key. Give each replacement a new ID. [TOTP.verify](../api/otp-io/classes/TOTP.md#verify) returns the matched time step or `null` on failure.

```js
function finish(users, { db, decrypt }) {
  return async (req, res, next) => {
    const pending = req.session.pending;
    if (!pending || Date.now() >= pending.until) return res.sendStatus(401);
    const user = await users.findActive(pending.id);
    if (!user) return res.sendStatus(401);

    const { rows: [key] } = await db.query(
      "SELECT id, ciphertext FROM totp_keys WHERE user_id = $1 AND active",
      [user.id]
    );
    if (!key) return res.sendStatus(401);
    const match = await check(await decrypt(key.ciphertext), req.body?.code);
    if (!match) return res.sendStatus(401);

    const result = await db.query(
      `UPDATE totp_keys SET last_counter = $1
       WHERE id = $2 AND user_id = $3 AND active AND last_counter < $1
       RETURNING id`,
      [match.counter, key.id, user.id]
    );
    if (result.rows.length !== 1) return res.sendStatus(401);
    req.logIn(user, err => err ? next(err) : res.redirect(303, "/account"));
  };
}
```

The conditional update lets only one concurrent request use a time step. [Passport](https://www.passportjs.org/concepts/authentication/login/) rotates the session on login and drops the pending data. Deny access on errors or missing enrollment.

## Test the flow

Request the account before entering a code and expect 401. Submit a fresh code in two pending sessions. Only one should redirect. If both fail, check [clock drift](totp.md#allow-for-clock-drift) and wait for the next code after enrollment.

Try two-factor authentication in the browser with public test data. Use the [2FA code generator](2fa-generator.md) to see a time-based OTP refresh, or build an enrollment link in the [2FA QR code generator](otpauth-qr-code.md).
