import { defineConfig } from 'wxt';

// Same reasoning as GrovLink Web Clipper's wxt.config.ts: `wxt build` always
// runs in Vite's "production" mode even for an everyday local "Load
// unpacked" test build, so that can't be used to tell "about to upload to
// the Chrome Web Store" apart from "just testing locally." This reads the
// same WXT_API_ENV env var lib/config.ts uses, set only by
// `npm run build:release`/`npm run zip:release`.
const isReleaseBuild = process.env.WXT_API_ENV === 'production';

// See https://wxt.dev/api/config.html
export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  srcDir: '.',
  // Back Office's extension uses WXT's default dev server port (3000). Manila
  // uses 3100 so both `npm run dev` sessions can run side by side.
  dev: {
    server: { port: 3100 },
  },
  manifest: {
    name: isReleaseBuild ? 'Manila' : 'Manila (dev)',
    description:
      'Quick time tracking and expense capture for Manila, without switching to the app.',
    version: '0.1.0',
    // Pins the extension to a fixed ID (aokohgcmhdgdahihoeglgohkdhnkbgoc) for
    // EVERY build, dev and release alike -- not just dev/testing. Since this
    // isn't going to the Chrome Web Store (a "release" build here just means
    // "pointed at the real API/Cognito instead of localhost", not "about to
    // publish"), there's no reason to ever drop the pinned key: doing so
    // would assign a new random ID on every reload. See dev-keys/README.md.
    key: 'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAnyE8EKIDCuBQ3eU0sa3GuI5jPNi5OsT41sjuJmVH1DZa9ZmfP3DE6S5r89JCUZfSIkaqn383MyYutY7A0ItqFrKTLbppwQmZjINdJmu624j8O7v79TXeTN/dLrJ5Nrp4YT0QbZWH9L/E9f1xuJ+4nw3ow+4mLrIYmjL81aV9hLHoLIRVy7LHElGp45DmnHGAtdqA1I8Zkjjuluht5gX2XO/MCGDf5pXfY00Xw7k+h/vP2bVfZiLVaqPHMK6ZCMycZfV93Wad6OczCp7lsjUdJC2WIk78K73TUU3/h0gZuC39L/InNumqA8Vs3dSzhx3jtgQvoYz4IRCv0bmEtLA2BQIDAQAB',
    permissions: ['storage', 'sidePanel', 'identity'],
    // Dev builds (npm run dev/build) talk to the local API; release builds
    // (npm run build:release, WXT_API_ENV=production) talk to the real
    // Manila API -- this is independent of whether the build
    // gets published anywhere (see the `key` comment above). host_permissions
    // is what lets fetch() calls from the side panel reach these origins
    // regardless of CORS response headers. Cognito password sign-in talks to
    // the regional Cognito IdP API (same as the admin app's aws-amplify auth);
    // Google sign-in exchanges its code at the pool's Cognito domain (*.amazoncognito.com).
    host_permissions: isReleaseBuild
      ? ['https://api.yourmanila.app/*', 'https://cognito-idp.us-west-2.amazonaws.com/*', 'https://auth.yourmanila.app/*', 'https://*.amazoncognito.com/*']
      : ['http://localhost:3101/*', 'https://cognito-idp.us-west-2.amazonaws.com/*', 'https://auth.yourmanila.app/*', 'https://*.amazoncognito.com/*'],
    icons: {
      16: 'icon/16.png',
      32: 'icon/32.png',
      48: 'icon/48.png',
      128: 'icon/128.png',
    },
    action: {
      default_icon: {
        16: 'icon/16.png',
        32: 'icon/32.png',
        48: 'icon/48.png',
        128: 'icon/128.png',
      },
    },
  },
});
