import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, db, googleProvider } from "./firebase";
import { Role, User } from "./types";
import { sendPasswordResetEmail } from "firebase/auth";
export type UserProfile = User;

// ---------- Firestore profile helpers ----------

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const snap = await getDoc(doc(db, "users", uid));
  if (!snap.exists()) return null;
  return snap.data() as UserProfile;
}

async function createUserProfile(
  uid: string,
  name: string,
  email: string,
  role: Role
): Promise<UserProfile> {
  const profile: UserProfile = { id: uid, name, email, role };
  await setDoc(doc(db, "users", uid), profile);
  return profile;
}

// ---------- Email / Password ----------

export async function signUpWithEmail(
  name: string,
  email: string,
  password: string,
  role: Role
): Promise<{ profile: UserProfile | null; error: string | null }> {
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    const profile = await createUserProfile(cred.user.uid, name, email, role);
    return { profile, error: null };
  } catch (err) {
    return { profile: null, error: friendlyAuthError(err) };
  }
}

export async function loginWithEmail(
  email: string,
  password: string,
  role: Role
): Promise<{ profile: UserProfile | null; error: string | null }> {
  try {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    const profile = await getUserProfile(cred.user.uid);
    if (!profile) {
      return { profile: null, error: "No profile found for this account. Please sign up first." };
    }
    if (profile.role !== role) {
      return {
        profile: null,
        error: `This account is registered as a ${profile.role}. Use the ${profile.role} login.`,
      };
    }
    return { profile, error: null };
  } catch (err) {
    return { profile: null, error: friendlyAuthError(err) };
  }
}

export async function resetPassword(email: string): Promise<{ error: string | null }> {
  try {
    await sendPasswordResetEmail(auth, email);
    return { error: null };
  } catch (err) {
    return { error: friendlyAuthError(err) };
  }
}
// ---------- Google ----------

export async function loginWithGoogle(
  role: Role
): Promise<{ profile: UserProfile | null; error: string | null }> {
  try {
    const cred = await signInWithPopup(auth, googleProvider);
    let profile = await getUserProfile(cred.user.uid);

    if (!profile) {
      profile = await createUserProfile(
        cred.user.uid,
        cred.user.displayName ?? "Unnamed",
        cred.user.email ?? "",
        role
      );
    } else if (profile.role !== role) {
      return {
        profile: null,
        error: `This Google account is registered as a ${profile.role}. Use the ${profile.role} login.`,
      };
    }

    return { profile, error: null };
  } catch (err) {
    return { profile: null, error: friendlyAuthError(err) };
  }
}

// ---------- Shared ----------

export async function logout() {
  await signOut(auth);
}

function friendlyAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code ?? "";
  if (code.includes("email-already-in-use")) return "An account already exists with this email.";
  if (code.includes("wrong-password") || code.includes("invalid-credential"))
    return "Incorrect email or password.";
  if (code.includes("user-not-found")) return "No account found with this email.";
  if (code.includes("weak-password")) return "Password should be at least 6 characters.";
  if (code.includes("too-many-requests")) return "Too many attempts. Try again later.";
  return (err as { message?: string })?.message ?? "Something went wrong. Please try again.";
}