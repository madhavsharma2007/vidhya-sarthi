const signInButton = document.getElementById('google-sign-in');
const signOutButton = document.getElementById('google-sign-out');
const profileName = document.getElementById('profile-name');
const profileStatus = document.getElementById('profile-status');
const avatar = document.querySelector('.sidebar-footer .avatar');

function showSignedOut(message) {
  profileName.textContent = 'Your study space';
  profileStatus.textContent = message || 'Notes stay on this device';
  avatar.replaceChildren(document.createTextNode('Y'));
  signInButton.hidden = false;
  signOutButton.hidden = true;
}

function showSignedIn(user) {
  profileName.textContent = user.displayName || user.email || 'Signed in';
  profileStatus.textContent = 'Notes stay on this device';
  avatar.replaceChildren();
  if (user.photoURL) {
    const image = document.createElement('img');
    image.src = user.photoURL;
    image.alt = '';
    avatar.append(image);
  } else {
    avatar.textContent = (user.displayName || user.email || 'G').slice(0, 1).toUpperCase();
  }
  signInButton.hidden = true;
  signOutButton.hidden = false;
}

function showError(message) {
  profileStatus.textContent = message;
  console.error('Firebase sign-in:', message);
}

async function initializeGoogleSignIn() {
  if (location.protocol === 'file:') {
    signInButton.disabled = true;
    showSignedOut('Run node server.js, then open localhost:3000');
    return;
  }

  try {
    const response = await fetch('/api/firebase-config');
    const setup = await response.json();
    if (!response.ok) throw new Error('Could not load Firebase configuration.');
    if (!setup.configured) {
      signInButton.disabled = true;
      showSignedOut(`Add Firebase settings to .env (${setup.missing.join(', ')})`);
      return;
    }

    const [{ initializeApp }, {
      getAuth,
      GoogleAuthProvider,
      onAuthStateChanged,
      signInWithPopup,
      signOut
    }] = await Promise.all([
      import('https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js')
    ]);
    const app = initializeApp(setup.config);
    const auth = getAuth(app);
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });

    onAuthStateChanged(auth, user => {
      if (user) showSignedIn(user);
      else showSignedOut();
    }, error => {
      showError(`Could not check sign-in status (${error.code}).`);
    });

    signInButton.addEventListener('click', async () => {
      signInButton.disabled = true;
      profileStatus.textContent = 'Opening Google sign-in...';
      try {
        await signInWithPopup(auth, provider);
      } catch (error) {
        const message = error.code === 'auth/unauthorized-domain'
          ? 'Add localhost to Firebase Authentication authorized domains.'
          : error.code === 'auth/popup-blocked'
            ? 'Allow pop-ups to sign in with Google.'
            : `Google sign-in failed (${error.code || 'unknown error'}).`;
        showError(message);
      } finally {
        signInButton.disabled = false;
      }
    });

    signOutButton.addEventListener('click', async () => {
      signOutButton.disabled = true;
      try {
        await signOut(auth);
      } catch (error) {
        showError(`Could not sign out (${error.code || 'unknown error'}).`);
      } finally {
        signOutButton.disabled = false;
      }
    });
  } catch (error) {
    signInButton.disabled = true;
    showSignedOut('Firebase setup could not be loaded. Restart the app server.');
    console.error('Could not initialize Firebase authentication:', error.message);
  }
}

initializeGoogleSignIn();
