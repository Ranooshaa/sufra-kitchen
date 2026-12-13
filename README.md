# Sufra kitchen

A dairy-free Middle Eastern meal planner for the family: a recipe library with category filters, one dinner a day, a shared plan where family members suggest dinners and the cook decides, an automatic grocery list, English and Arabic, and push notifications.

- Front end: plain HTML in `index.html`, served by GitHub Pages.
- Data, sign-in and notifications: Supabase (tables `households`, `members`, `docs`, `recipes`, `suggestions`, `push_subs`; edge function `notify`).
- The Supabase key in `index.html` is the public anon key. Data is protected by row-level security: only members of a household can read it, and only the cook can change the plan and recipes.
