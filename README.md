# ITU Learn — LMS starter project

A student-developed Learning Management System starter for the CS150 Lab 14.

## Files
- `index.html` — page structure and forms
- `style.css` — responsive layout and visual design
- `app.js` — login, course, assignment and completion logic
- `firebase-config.js` — Firebase web app configuration (you must fill this in)
- `firestore.rules` — starter Firestore access rules

## 1. Create the Firebase project
1. Open https://console.firebase.google.com and create a project.
2. Add a Web App to the project and copy its Firebase configuration.
3. Paste the values into `firebase-config.js`.
4. In Authentication → Sign-in method, enable Email/Password.
5. In Firestore Database, create a database.
6. Open Firestore Rules, paste the contents of `firestore.rules`, and publish.

## 2. Run the website
Do not open `index.html` by double-clicking it. Use a local development server, such as the VS Code Live Server extension. Open the local URL shown by Live Server.

## 3. Git and GitHub
Create a GitHub repository, then in the VS Code terminal run (replace the URL):
```bash
git init
git add .
git commit -m "Initial LMS project setup"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
git push -u origin main
```
After each major feature:
```bash
git add .
git commit -m "Describe the feature"
git push
```
The lab requires at least five meaningful commits.

## 4. Important security notes
- Never put passwords or Firebase service-account private keys in this project.
- The Firebase web configuration is intended for client-side apps; protect your data with Firestore Security Rules.
- These starter rules let signed-in users read shared courses and assignments. A user can create a course or assignment, but only its creator can edit or delete it. Users can only manage their own completion records.
- This starter does not implement instructor/student roles. Do not add a role selector and treat it as secure authorization.
- Use sample data and test accounts, not real student records.

## 5. Test checklist
- Register a test account, log in, and log out.
- Add a course and confirm it appears in the list.
- Create an assignment for that course.
- Mark it completed.
- Refresh the page and confirm the data remains.
- Create a second test account and check shared course/assignment visibility.
- Check that another user's completion record is not accessible.
- Test on desktop and mobile sizes.

## 6. Deploy
Push the finished project to GitHub. In the repository open Settings → Pages, choose deployment from the `main` branch (root folder), and save. Test the generated public URL and Firebase features.

## Current limitations to complete
This is a starter, not a finished submission. Add course detail views, stronger input validation, any instructor/student permissions required by your instructor, and improve the design/content. Test Firestore rules in the Firebase Rules Playground before relying on them.
