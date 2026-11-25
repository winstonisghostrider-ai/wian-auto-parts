/* WIAN customer accounts: Firebase web settings.
   Accounts stay OFF while apiKey is empty; the wishlist still works on each device.
   These values are NOT secret (Firebase designs them to be public). Security comes from
   firestore.rules and from restricting the API key to wianautoparts.com in Google Cloud.
   Paste the values from Firebase console > Project settings > Your apps > Web app. */
window.WIAN_FIREBASE = {
  apiKey: "",
  authDomain: "",
  projectId: "",
  appId: ""
};
