# UDDR1-FARMBOOK feature review

Reviewed 4 December 2026 against the Farmbook reverse pitch and Android pilot build 0.7.1.

## What a member can do today

| Pitch promise | Available in the web app and APK |
| --- | --- |
| Choose a role | On first opening the market, select Farmer, Buyer, Seller, or Investor. Return visits retain the role. The top role button also opens profile and municipality settings. |
| Keep an account across devices | Register as a guest to keep existing listings and chats. Verify the email address, sign in on another device, edit a profile, or reset a forgotten password. |
| Post a buyer’s budget | Enter “need bigas yung 60 per kilo,” add quantity and pickup municipality, and review before posting. Farmers can find the request by choosing Find crop buyers. |
| Offer supplies or capital | Sellers can post supplies and machines for rent. Investors can post a principal amount, total interest over the term, and a repayment period. |
| Find a trading partner | Search listings by product or place. Filter by category, intent, municipality, or saved items. Open an offer to see price, unit, quantity, and seller details. |
| Post a harvest, rental, or funding need | Choose the post type, enter the details, review, and publish. Drafts survive a reload. Shared posts reach other members. Owners can close and reopen availability. |
| Show the goods | Attach one optional photo on the Details step. Review or replace it before posting. Members tap View photo to see a compressed copy in the farm market or Retail Place. |
| Shop by the jar, kilo or bundle | Open Retail Place to search stock, price, stall and pickup location. Farmers and sellers can review and publish a retail offer. Buyers can message the owner. |
| Watch the feature tour | The one-minute ad follows a grower posting a photo, checking a dated PSA price, and answering a buyer in Tawaran. It also shows Retail Place and the role selector. Members can select portrait or landscape, enable captions, or read a summary. |
| Check a price | Market → Prices shows the source, grade when available, location and observation period. Comparable per-kilogram farm offers show their difference from a recent official farmgate figure. The directory also includes dated DA retail figures. |
| Negotiate directly | Members can send price proposals, pickup details, and quick replies in private, two-person conversations. Practice listings identify their simulated chat. |
| Prepare a reply | Tulong sa deal explains the posted rate and quantity, computes a total when units match, and offers two Taglish questions selected with DeepSeek. Tap a question to edit it in the conversation before sending. |
| Find an official advisory | Weather, animal health, and program cards identify the agency and reference issue or publication date. Members can open the original government source. |

The buyer and investor examples support sourcing and funding conversations. Pickup, actual payment, delivery, loan approval, and repayment are arranged by the parties. The APK supports device-only practice offline. Posting to the shared market and receiving another member’s messages require a connection.

## Remaining work for wider use

| Priority | Gap seen in this review | What would demonstrate completion |
| --- | --- | --- |
| Pilot | The price directory covers selected crops, live hogs and monitored areas. Some series have months without a reported sale. | Field-test whether a grower can identify the applicable geography and grade and recognize when a report is too old for a comparison. |
| Pilot | The advisory tab is a curated reading list. An older bulletin can describe areas whose status has since changed. | Update official bulletins with issue date, affected locations, and expiry or supersession. Test that a withdrawn alert disappears from current alerts and remains identifiable in the archive. |
| Field test | The under-30-second posting goal, legibility, and use on weak Philippine mobile connections still need measurements with the intended users. | Observe first-time farmers posting a priced harvest on their own Android phones. Record time, failed attempts, data transferred, and whether each farmer can identify the benchmark period and send a pickup message without help. |
| Wider public release | Members can close an offer. Correcting its price requires a replacement listing, and the app has no member-facing report or block action. The APK currently uses the prototype signing key. | Let an owner correct an offer while keeping existing conversations intact. Exercise a report-and-review path and block unwanted contacts. Verify installation and updates with the intended long-term distribution key. |

## What the pilot should measure

The pitch proposes **20% lower production cost per hectare, 50% more working capital per farm, 20% higher yield per hectare, and 80% active member participation**. Establish a baseline for the same crop and season and define an active member before reporting results. Sponsored agri-ads, paid boosts, and aggregate institutional reports are proposed revenue streams.

## Verification

- Exercised first-time, dismissed, returning, and explicit role selection. Checked all four roles, draft recovery, posting, source-linked price comparisons, advisory dates, bookmarks, and practice chat in Chromium.
- Opened all four navigation tabs at widths of 320, 390, 768, and 1440 pixels and checked for horizontal overflow.
- Used two independent browser sessions against local Firebase emulators. A buyer discovered a farmer’s post, negotiated in both directions, reopened the conversation, and saw the listing disappear and reappear when the owner changed availability. The Firestore rules suite also checked that unauthenticated and unrelated clients cannot read private data or change another member’s offer.
- Exercised guest registration, email verification, password reset, account sign-in on a separate browser, private profile access rules, and sign-out across tabs against Firebase emulators. Email action tests used emulator messages.
- Tested buyer quick fill, a seller’s supply and rental workflows, farmer requests and investor funding terms. The quick-fill checks used offline sample input.
- Tested the trade guide offline at 320, 390 and 768 pixels. Two independent Firebase emulator accounts confirmed that opening a suggested reply sends zero messages and pressing Send delivers the edited message once to the listing owner.
- On an Android 15 emulator, updating from the public 0.2.0 APK retained the guest identity, saved listing, and Buyer role. The 0.3.0 pilot uses the same signing certificate. All 27 packaged web files matched source and Android pilot lint passed. Physical-device field testing remains open.
- Updating the same pilot from 0.3.0 to 0.4.0 on Android 15 retained the Farmer role and a bookmarked buying request. The installed helper calculated ₱6,000 for that request and opened an editable question in Tawaran. All 29 packaged web files matched source and Android lint reported zero issues.
- In 0.4.1, one hosted DeepSeek V4.1 Flash request ranked all 15 trading situations. The installed Android 15 update preserved the 0.4.0 bookmark and role and displayed the new question pair offline. A 320px and 390px mobile browser showed the same pair. All 29 bundled Android web files matched source and pilot lint reported zero issues.
- In 0.5.0, two emulator accounts exercised a retail post, search, private conversation, and the owner's availability controls. Browser checks at 320, 390 and 1440 pixels exercised both video cuts, captions, seeking and switching formats. An Android 15 pilot upgrade from 0.4.1 retained the Buyer's role and bookmark, opened the ube-jam listing and Tawaran, and displayed both film options. Android lint reported zero issues.
- In 0.6.0, two independent browser accounts on Firebase emulators published and viewed a retail photo. Browsing issued zero photo requests. An interrupted request could be retried, and reopening the photo reused the downloaded copy. Device-only tests covered quota recovery, reloading a post, photo-free posting and layouts at 320, 390 and 1440 pixels. The rules suite checked author ownership, atomic publishing and the 48 KiB limit.
- On Android 15, installing 0.6.0 over 0.5.1 kept the role and bookmark. The native picker supported canceling and reopening, and a selected photo appeared in review and on the published device-only listing. The APK requests only internet access. Android lint passed and all 34 packaged web assets matched the tested files.
- In 0.7.0, both official sources returned 34 dated series. Chromium and WebKit displayed the 24 PSA farmgate and 10 DA retail figures and calculated the sample dry-palay offer at ₱0.72/kg below the October 2026 Pangasinan reference. Checked the price directory at 320, 390, 768 and 1440 pixels. Price tests cover report parsing, unit/grade/location matching, stale reports, offline access and preserving last-known figures on a failed refresh.
- In 0.7.1, the one-minute ad includes 48 seconds of recorded app use with two local test accounts, Taglish narration and two timed text tracks. Verified both Full HD exports, mobile playback copies and end-card QR codes. The Android 15 upgrade retained the Farmer role and an existing photo listing. The video format controls and demo summary were accessible in the upgraded pilot.
