# MunchMap Foundation

MUNCHMAP RESTAURANT PORTAL

BUILD 01: FOUNDATION ONLY



IMPORTANT:



This is the first controlled build phase of the MunchMap Restaurant Portal.



Do not build the complete application.



Do not implement restaurant authentication, onboarding workflows, menu management, orders, reviews, billing, subscriptions, delivery, notifications, or other business functionality yet.



This prompt establishes the technical and visual foundation that all later Restaurant Portal builds will use.



The implementation must be based on the actual existing codebase.



==================================================

1. INSPECT BEFORE MODIFYING

==================================================



Before making ANY change:



1. Inspect the entire existing project structure.

2. Identify the framework and build system currently being used.

3. Identify the existing entry points.

4. Identify the current routing structure.

5. Identify the current styling system.

6. Identify whether Tailwind, CSS modules, plain CSS, or another styling approach is currently being used.

7. Identify existing reusable components.

8. Identify existing utility functions.

9. Identify existing environment variables.

10. Identify existing PocketBase configuration.

11. Identify any existing database schema or PocketBase migration/configuration files.

12. Identify the current PWA configuration.

13. Identify the current deployment configuration.

14. Identify the current build scripts.

15. Identify any existing authentication logic.

16. Identify any existing API or backend integration.

17. Identify any existing storage configuration.

18. Identify anything that should be preserved rather than recreated.



Do not assume that existing implementation is correct.



Do not assume that previous prompts were implemented correctly.



Verify the actual implementation before changing it.



If something already exists and is usable, reuse it.



If something is incorrect, explain the problem before replacing it.



Do not fabricate files, routes, collections, environment variables, integrations, or deployment settings that do not exist.



==================================================

2. APPLICATION PURPOSE

==================================================



This application is the MunchMap Restaurant Portal.



It is a Progressive Web App used by restaurants to manage their MunchMap restaurant account and operations.



This is NOT the public MunchMap website.



This is NOT the customer ordering application.



The three applications will eventually share one PocketBase database.



The applications must therefore be designed as separate frontends communicating with a shared backend data model.



Do not create a separate database architecture for this application.



==================================================

3. TECHNOLOGY FOUNDATION

==================================================



Preserve the existing approved technology stack where possible.



The application must remain compatible with:



- React

- Vite

- Progressive Web App architecture

- PocketBase

- S3 compatible object storage

- Python based server-side processing/automation where required

- Docker based deployment

- Coolify based deployment



Do not introduce another backend framework unless the existing project already requires it.



Do not introduce another database.



Do not introduce a second source of truth for application data.



==================================================

4. POCKETBASE FOUNDATION

==================================================



Establish the application's PocketBase integration foundation.



The project must contain a PocketBase schema export/configuration represented by:



pb.json



The schema must be structured so that it can later be merged with the schemas from:



1. Restaurant Portal

2. Customer Ordering Portal

3. Public Website



These applications will eventually use ONE shared PocketBase database.



Do not create duplicate collections simply because different applications use the same data.



Do not create unnecessary collections at this stage.



Only create the minimum foundational collections that are genuinely required for the architecture.



Do not implement the complete business schema yet.



If the existing project already contains PocketBase collections, inspect them first and preserve valid work.



==================================================

5. ENVIRONMENT CONFIGURATION

==================================================



Create or standardise the environment configuration required by the application.



Do not hardcode:



- PocketBase URLs

- S3 credentials

- secret keys

- API keys

- authentication secrets

- deployment secrets

- payment credentials

- email provider credentials



Use environment variables.



Create an appropriate example environment file if one does not already exist.



Never place real credentials into source code.



Never expose server-only secrets through client-side environment variables.



==================================================

6. PWA FOUNDATION

==================================================



Establish the Restaurant Portal as a Progressive Web App.



The foundation must support:



- installability

- application manifest

- application icons

- appropriate application name

- theme colour configuration

- responsive behaviour

- service worker architecture

- appropriate offline handling foundation



Do not build offline business functionality yet.



Do not pretend the application supports offline restaurant operations unless that functionality is actually implemented.



The PWA must behave like a professional web application when installed on a mobile device.



==================================================

7. ROUTING FOUNDATION

==================================================



Create the route architecture without implementing the complete functionality behind the routes.



Establish clear separation between:



PUBLIC ROUTES



/auth

/auth/login

/auth/register

/auth/forgot-password



APPLICATION ROUTES



/app

/app/dashboard

/app/onboarding

/app/menu

/app/orders

/app/reviews

/app/billing

/app/settings



These routes are structural placeholders at this stage.



Do not build their complete functionality.



The routing structure must support protected routes later.



Authentication protection will be implemented in the next build phase.



Do not create fake authentication just to make the routes appear functional.



==================================================

8. APPLICATION SHELL

==================================================



Create the Restaurant Portal application shell.



The shell should include the structural foundation for:



- sidebar/navigation

- mobile navigation

- header

- main content area

- account area

- notification area

- responsive layout

- page container

- loading state

- error state

- empty state



Do not fill the dashboard with fake statistics.



Do not create fake orders.



Do not create fake restaurants.



Do not create fake menu items.



Do not create fake customer data.



Do not create fake reviews.



Do not create fake billing information.



The shell can contain clearly identified structural placeholders where necessary, but these must not pretend to be real data.



==================================================

9. DESIGN SYSTEM

==================================================



Create a centralized design token system.



Use CSS variables/design tokens for:



- background

- foreground

- surface

- surface elevated

- border

- muted text

- primary

- secondary

- success

- warning

- danger

- focus

- spacing

- radius

- typography

- shadows

- transitions



Do not repeatedly hardcode colours throughout components.



All components must consume the centralized tokens.



The approved MunchMap colour palette will be provided separately.



Do not invent a competing brand palette.



If the colour palette is not yet available in the project, create the token structure without inventing final brand colours.



==================================================

10. THEMING

==================================================



The application must support:



- Light mode

- Dark mode

- System mode



The default must follow the user's system preference.



Do not force dark mode as the default when the user's system is configured for light mode.



The theme preference must persist.



Theme switching must not require page reload.



Use the central design tokens for all theme values.



==================================================

11. VISUAL RULES

==================================================



These are permanent MunchMap UI rules.



DO NOT use gradients.



DO NOT use decorative gradient backgrounds.



DO NOT use decorative section badges positioned above headings.



DO NOT use excessive glassmorphism.



DO NOT use excessive floating cards.



DO NOT use unnecessary decorative elements.



DO NOT use sparkle icons.



A sparkle icon is prohibited.



Do not use sparkle icons to represent AI, automation, intelligence, suggestions, or anything else.



Avoid decorative bolt icons as well. A bolt may only be used when it has a genuine semantic purpose.



Do not center-align content unless there is a clear design reason to do so.



Default to left-aligned content.



Do not create oversized hero sections inside the application.



Do not create marketing-style layouts inside the restaurant dashboard.



The interface must feel like a professional operational application.



==================================================

12. COPY RULES

==================================================



All user-facing copy must use simple plain English.



Write for ordinary restaurant owners and staff.



Do not use unnecessary technical terminology.



Do not write explanations that sound like developer documentation.



Do not use vague interface language.



Avoid generic CTA labels such as:



"Continue"



"Submit"



"Proceed"



"Manage"



"Learn More"



when a more specific action can be stated.



CTA text must communicate the next action.



Examples:



"Add restaurant details"



"Create menu item"



"Review order"



"Update opening hours"



"Save changes"



"Complete onboarding"



"Add payment method"



Use the shortest wording that clearly tells the user what happens next.



==================================================

13. EMPTY STATES

==================================================



There must be no dead-end empty states.



An empty state must explain what the user needs to do next.



Bad:



"No menu items"



Better:



"Your menu is empty. Add your first menu item to start taking orders."



The empty state must contain an appropriate action when an action is available.



Do not create empty states merely for visual completeness.



They must guide the user forward.



==================================================

14. SUCCESS AND FAILURE FEEDBACK

==================================================



Never implement silent success.



Never implement silent failure.



Every important user action must provide visible feedback.



Create a reusable notification/toast system capable of showing:



- success

- error

- warning

- informational messages



The notification system must be reusable throughout the application.



Do not implement business-specific notifications yet.



Build only the reusable foundation.



Errors must explain what happened and, where possible, what the user should do next.



==================================================

15. FORM FOUNDATION

==================================================



Create reusable form foundations for future functionality.



Forms must support:



- labels

- required fields

- validation messages

- focus states

- disabled states

- loading states

- error states

- accessible inputs



Do not implement restaurant-specific forms yet.



Input validation will be a mandatory requirement throughout the application.



Client-side validation must never be treated as the only security layer.



Server-side validation will also be required.



==================================================

16. FILE UPLOAD SECURITY FOUNDATION

==================================================



Do not implement complete document upload functionality yet.



However, establish the architecture so future file uploads can use secure validation.



The system must eventually reject:



- executable files

- ZIP archives

- suspicious file types

- unsupported file extensions

- files with misleading MIME types

- malicious document content



Documents must not simply be trusted because the filename says it is a PDF, Word document, image, or other allowed type.



Future upload processing must inspect the actual file.



Files must eventually be processed before being persisted to storage.



The server must not become permanent document or image storage.



S3 compatible object storage will be used for persistent document and image storage.



Python based processing/inspection should be used where appropriate for deeper file inspection and sanitisation.



Do not implement this entire processing pipeline in this build.



Document the required integration point for the future Python processing layer.



==================================================

17. STORAGE ARCHITECTURE

==================================================



Establish the architectural rule:



DATABASE = structured application data



S3 = persistent documents and images



APPLICATION SERVER = processing and application logic



Do not store permanent restaurant documents or images directly on the application server.



Do not create local filesystem storage as a permanent upload solution.



==================================================

18. SECURITY BASELINE

==================================================



Establish the security architecture required for future implementation.



The Restaurant Portal will require:



- secure authentication

- password hashing

- protected routes

- session management

- rate limiting

- input validation

- secure file handling

- MFA

- unfamiliar login detection/alerts

- secure environment variables

- server-side authorization

- appropriate access control



Do not implement all authentication functionality in this build.



Create the foundation so the next authentication build can be implemented cleanly.



==================================================

19. DEPLOYMENT FOUNDATION

==================================================



Inspect the existing deployment configuration before changing it.



The application is intended to run in a containerised deployment environment using Docker and Coolify.



Do not invent deployment infrastructure.



Preserve valid existing configuration.



Verify:



- production build

- environment variable handling

- Docker configuration

- health check requirements

- application port configuration

- SPA/PWA routing behaviour

- production asset handling



Do not claim deployment is successful unless it has actually been verified.



==================================================

20. ERROR HANDLING

==================================================



Create a consistent application error handling foundation.



Errors must not result in:



- blank screens

- silent failures

- unexplained redirects

- broken navigation



Create reusable handling for:



- application errors

- failed requests

- unavailable backend

- invalid routes

- loading failures



Do not create fake recovery behaviour.



If recovery is impossible, clearly explain what the user should do.



==================================================

21. ACCESSIBILITY FOUNDATION

==================================================



Establish accessible defaults:



- semantic HTML

- keyboard navigation

- visible focus states

- appropriate labels

- appropriate button semantics

- sufficient contrast

- accessible form errors

- screen reader friendly structure



Do not treat accessibility as a later cosmetic task.



==================================================

22. RESPONSIVE FOUNDATION

==================================================



The Restaurant Portal must work across:



- desktop

- laptop

- tablet

- mobile



Do not simply shrink the desktop interface.



Navigation, tables, forms, menus, and operational views must eventually adapt to smaller screens.



At this stage establish the responsive layout foundation only.



==================================================

23. COMPONENT ARCHITECTURE

==================================================



Create reusable components rather than repeatedly rebuilding the same UI.



The architecture should support reusable components for:



- buttons

- inputs

- forms

- cards

- dialogs

- drawers

- dropdowns

- tables

- notifications

- alerts

- loading states

- empty states

- error states

- navigation

- page headers

- confirmation dialogs



Do not create a huge component library without purpose.



Only establish components that are genuinely required by the foundation.



==================================================

24. DO NOT BUILD YET

==================================================



Do NOT implement:



- restaurant registration logic

- restaurant login logic

- MFA logic

- password reset logic

- restaurant onboarding logic

- menu CRUD

- combo logic

- order management

- live ordering

- reviews

- subscription billing

- restaurant payouts

- delivery integrations

- customer accounts

- customer ordering

- vouchers

- promotions

- payment processing

- email workflows

- SMS workflows

- WhatsApp workflows

- driver tracking

- analytics

- AI features



These belong to later controlled build phases.



==================================================

25. CODE QUALITY

==================================================



Do not create unnecessary abstractions.



Do not duplicate logic.



Do not create dead code.



Do not create mock backend services that will later have to be removed.



Do not use fake data as a substitute for actual architecture.



Do not hide errors.



Do not silently catch errors.



Do not hardcode configuration that belongs in environment variables.



Do not modify unrelated files.



==================================================

26. REQUIRED RESULT

==================================================



At the end of this build phase, the Restaurant Portal should have:



1. A clean application foundation.

2. A working PWA structure.

3. A clean routing structure.

4. A reusable application shell.

5. A centralized CSS token system.

6. Light, dark, and system themes.

7. The approved design architecture ready for the MunchMap palette.

8. Reusable notifications.

9. Reusable loading, error, and empty states.

10. Form and validation foundations.

11. PocketBase integration foundation.

12. A PocketBase pb.json schema foundation.

13. Environment configuration.

14. Storage architecture prepared for S3.

15. Security architecture prepared for the next phase.

16. Deployment configuration preserved and verified.

17. No fabricated business data.

18. No unnecessary business functionality.



==================================================

27. FINAL VERIFICATION

==================================================



Before declaring this build complete:



1. Run the production build.

2. Check for TypeScript errors if TypeScript is being used.

3. Check for lint errors if linting exists.

4. Verify routes.

5. Verify theme switching.

6. Verify system theme behaviour.

7. Verify PWA configuration.

8. Verify PocketBase configuration.

9. Verify environment variable references.

10. Verify no secrets are hardcoded.

11. Verify no gradients exist.

12. Verify no sparkle icons exist.

13. Verify no unnecessary decorative section badges exist.

14. Verify there are no silent success/failure paths in the foundation.

15. Verify responsive behaviour.

16. Verify that no business functionality outside this build phase was introduced.



Do not tell me something is complete unless you actually verified it.



If something cannot be verified, explicitly state that it could not be verified.



At the end, provide a concise implementation report containing:



- What was inspected

- What was changed

- Files created

- Files modified

- PocketBase changes

- Routes created

- Environment variables required

- Deployment changes

- What was intentionally NOT implemented

- Any unresolved issues

- Any decisions that require my approval before the next build phase



Do not proceed into the next build phase automatically.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/2adc595e-def7-4519-aa50-517d054f8fcb).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
