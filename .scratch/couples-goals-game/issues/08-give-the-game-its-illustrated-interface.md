# 08: Give the game its illustrated interface

**What to build:** After the core flows work, replace the current plain interface with a mobile-friendly, Brazilian Portuguese game interface inspired by the pixel-art mockup shared in the conversation on 14 December 2026. The mockup shows three main views: home, objectives, and scoreboard. Keep the existing account, invitation, objective, task, confirmation, score, and reusable activity flows usable.

**Blocked by:** 06: Show and archive weekly scores; 07: Reuse activity templates

**Category:** enhancement

**Status:** ready-for-agent

**Implementation:** complete

**Visual direction:** Warm cream and brown colors, green action buttons, pixel-art scenery and small playful details such as stars, trees, books, and a trophy. The couple characters should be inspired by the photo and mockup supplied by the user. The original personal photo is a design reference, not an asset to publish. Preserve readability and usable controls if illustrations are unavailable.

- [x] Home shows the couple's current weekly points and tasks waiting for the signed-in partner's confirmation, with clear confirm and reopen actions.
- [x] Objectives shows each objective's progress and its tasks with point values, owners, and clear open, awaiting confirmation, and confirmed states. Partners can still create and edit objectives and tasks, submit tasks, and use saved activity templates.
- [x] Scoreboard shows both partners' current weekly points and past weeks in Brazilian Portuguese.
- [x] Navigation between Home, Objectives, and Scoreboard works on phone and desktop screens; account access and invitation remain easy to find and use.
- [x] The layout, text, and controls remain readable and keyboard accessible. Important state and actions are conveyed by text as well as color and illustrations.
- [x] Browser acceptance tests cover navigation and the existing two-partner task flow through the redesigned interface; existing requests continue to work with or without the optional artwork.
- [x] Both partners can choose artwork for objectives and tasks, including books, dumbbells, and both characters reading, running, and lifting. Tasks can inherit the objective illustration.

## Comments

The local branch `prototype/valley` (70b771d) preserves the three read-only prototypes. Run Vite with Django and open the paired home at `/?variant=A`, B or C. A keeps weekly scores and pending reviews together on small screens. The implementation follows the three-screen countryside mockup, with a two-column layout on desktop.

The optional art key in migration 0003 stores the selected illustration for both partners. Existing objectives fall back to the target. An empty task choice follows its objective. Score portraits follow account creation order.
