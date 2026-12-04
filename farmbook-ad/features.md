# From harvest to pickup

A 60-second Farmbook feature film for Filipino farmers, buyers, equipment and input sellers, investors and local retail shoppers. The 16:9 and 9:16 compositions use separate layouts for titles, product screenshots, offer details and the final QR.

## Edit and render

Run `npm ci` and `npm run studio` in this directory. In Studio, select **FarmbookFeaturesLandscape** or **FarmbookFeaturesPortrait**. With FFmpeg on your path, run `npm run render:features` to export both 24 fps H.264/AAC MP4s into `../public-media/`. Use `npm run render:features:landscape` or `npm run render:features:portrait` for a single cut. Each MP4 carries an English subtitle track from `../public-media/farmbook-features.vtt`.

The edit lives in `src/features.tsx`. Its scene boundaries are in `src/feature-timing.json`, with separate narration and music tracks. The original FarmbookAd composition and its render command are available in the same project.

## Creative sources

The film uses nine screenshots captured from the prototype in a clean demonstration session. The deal conversation is visibly labeled Demo chat. Offer amounts, stock, loan terms and pickup points illustrate the corresponding sample listings. The ending QR opens the Farmbook landing page, which offers both web and APK links.

Produce, farm and equipment photos come from Farmbook's existing image library. The music extends the first film's original plucked-string score. The English narration was synthesized locally with the Samantha voice. On-screen product copy and the English caption track carry the story with the sound off.

The illustrative opening photo, `public/features/market-hero.webp`, was created with the built-in ImageGen tool using this prompt.

> Create a horizontal 3:2 editorial campaign photograph for a Filipino farm marketplace. Natural documentary-looking morning photograph of a Filipino woman vegetable grower in her forties with a warm matter-of-fact expression, and a Filipino man small-shop buyer in his thirties in an open-sided Pangasinan public market. The grower lifts a shallow rattan basket of red tomatoes onto a waist-height wood stall counter for the buyer. Their hands are relaxed and anatomically correct. Off-white canvas awning, green metal supports, bamboo baskets, eggplants and tomatoes; warm window light and softly lit cream and leaf-green background. Looking at the produce rather than posing for the camera. Clothing is everyday work clothing, no costumes. Both faces and the basket grouped mainly in the RIGHT 60% of the horizontal frame, compose with generous air above and clear subjects for both landscape and portrait crops. Authentic colors, sharp faces, 35mm documentary lens, subtle film grain, restrained saturation, no logos, text, posters or typography.
