/* =====================================================================
   SITE SETTINGS — this is the only file you need to edit.
   Open it in any text editor (Notepad, VS Code…), change the values,
   save, and upload it again. Text values go between the quotes '…'.
   ===================================================================== */
window.SITE_CONFIG = {

  /* Your email, shown on the Privacy policy page. */
  contactEmail: 'your-email@example.com',

  /* ---------------------------------------------------------------
     YOUR OWN AD IMAGES
     Put the image files in the "ads" folder, then list them here.
       vertical: right-side banner on computers, 300 × 600 pixels
       mobile:   banner at the top on phones/tablets, 320 × 100 pixels
     Each ad: image file, link (optional) and a short description.
     Remove the // at the start of a line to turn that ad on.
     Leave a list empty [] to show a "Your ad here" placeholder.
     --------------------------------------------------------------- */
  ads: {
    rotateSeconds: 8,
    vertical: [
      // { image: 'ads/vertical-1.jpg', link: 'https://example.com', alt: 'My first ad' },
      // { image: 'ads/vertical-2.jpg', link: 'https://example.com/shop', alt: 'My second ad' },
    ],
    mobile: [
      // { image: 'ads/mobile-1.jpg', link: 'https://example.com', alt: 'My mobile ad' },
    ],
  },

  /* ---------------------------------------------------------------
     GOOGLE ADSENSE (optional)
     Once AdSense approves your site, paste your publisher ID
     (looks like 'ca-pub-1234567890123456') and the ad unit slot IDs.
     When this is filled in, AdSense ads replace your own images.
     --------------------------------------------------------------- */
  adsense: {
    client: '',        // e.g. 'ca-pub-1234567890123456'
    verticalSlot: '',  // slot ID of a 300×600 (or responsive) ad unit
    mobileSlot: '',    // slot ID of a 320×100 (or responsive) ad unit
  },

  /* ---------------------------------------------------------------
     GOOGLE ANALYTICS 4 (optional) — visitor statistics
     Paste your Measurement ID (looks like 'G-XXXXXXXXXX').
     Statistics load only for visitors who accept cookies.
     --------------------------------------------------------------- */
  analytics: {
    gaId: '',
  },
};
