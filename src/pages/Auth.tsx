import { useState } from 'react';
import { auth, googleProvider } from '../lib/firebase';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signInWithPopup, 
  sendPasswordResetEmail,
  getMultiFactorResolver,
  PhoneAuthProvider,
  PhoneMultiFactorGenerator,
  RecaptchaVerifier
} from 'firebase/auth';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';

interface FriendlyError {
  code: string;
  titleEn: string;
  titleBn: string;
  messageEn: string;
  messageBn: string;
  stepsEn: string[];
  stepsBn: string[];
  rawMessage: string;
}

function parseFirebaseAuthError(err: any): FriendlyError {
  const code = err?.code || '';
  const rawMessage = err?.message || String(err);

  let titleEn = "An error occurred";
  let titleBn = "একটি ত্রুটি ঘটেছে";
  let messageEn = "We encountered an issue during authentication.";
  let messageBn = "অথেনটিকেশন করার সময় একটি সমস্যা হয়েছে।";
  let stepsEn: string[] = ["Please try again or contact support if the problem persists."];
  let stepsBn: string[] = ["অনুগ্রহ করে পুনরায় চেষ্টা করুন অথবা সমস্যা দূর না হলে সহায়তার জন্য যোগাযোগ করুন।"];

  if (code === 'auth/unauthorized-domain') {
    titleEn = "Domain Not Authorized";
    titleBn = "ডোমেইন অথরাইজড করা নেই";
    messageEn = "The domain hosting this app (e.g. Netlify) is not authorized in your Firebase project Settings.";
    messageBn = "আপনার ব্যবহৃত নেটলিফাই (Netlify) বা প্রোডাকশন ডোমেইনটি ফায়ারবেসে অথরাইজড করা নেই।";
    stepsEn = [
      "Go to the Firebase Console (console.firebase.google.com).",
      "Open your project and go to Authentication > Settings > Authorized domains.",
      "Click 'Add domain'.",
      "Enter your Netlify domain (e.g., your-app.netlify.app) and click Add.",
      "Refresh this page and try again!"
    ];
    stepsBn = [
      "ফায়ারবেস কনসোলে (console.firebase.google.com) প্রবেশ করুন।",
      "আপনার প্রজেক্টে গিয়ে Authentication > Settings > Authorized domains-এ যান।",
      "‘Add domain’ বাটনে ক্লিক করুন।",
      "আপনার নেটলিফাই ডোমেইনটি (যেমন: your-app.netlify.app) লিখে যুক্ত করুন।",
      "এই পেজটি রিফ্রেশ (Refresh) করে পুনরায় চেষ্টা করুন!"
    ];
  } else if (code === 'auth/operation-not-allowed') {
    titleEn = "Sign-in Provider Disabled";
    titleBn = "সাইন-ইন মেথড নিষ্ক্রিয় করা আছে";
    messageEn = "Email/Password or Google Sign-In is disabled in your Firebase Console.";
    messageBn = "ফায়ারবেস কনসোলে ইমেইল/পাসওয়ার্ড অথবা গুগল সাইন-ইন নিষ্ক্রিয় করা আছে।";
    stepsEn = [
      "Go to the Firebase Console.",
      "Navigate to Authentication > Sign-in method.",
      "Find Email/Password (or Google), click edit, and toggle Enable to active.",
      "Save the settings and try logging in/signing up again!"
    ];
    stepsBn = [
      "ফায়ারবেস কনসোলে প্রবেশ করুন।",
      "Authentication > Sign-in method অপশনে যান।",
      "Email/Password (অথবা Google) সিলেক্ট করুন এবং Enable (সক্রিয়) টগলটি অন করুন।",
      "সেটিংসটি সেভ (Save) করুন এবং পুনরায় চেষ্টা করুন!"
    ];
  } else if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    titleEn = "Incorrect Email or Password";
    titleBn = "ভুল ইমেইল অথবা পাসওয়ার্ড";
    messageEn = "The email or password you entered is incorrect, or no account exists with this email.";
    messageBn = "আপনার দেওয়া ইমেইল অথবা পাসওয়ার্ডটি ভুল, অথবা এই ইমেইল দিয়ে কোনো অ্যাকাউন্ট তৈরি করা হয়নি।";
    stepsEn = [
      "Check your email and password for typos.",
      "If you are registering for the first time, click 'Sign up' at the bottom to register first.",
      "If you forgot your password, enter your email and click 'Forgot password?' to get a reset link."
    ];
    stepsBn = [
      "আপনার ইমেইল এবং পাসওয়ার্ডের বানান চেক করুন।",
      "আপনি যদি নতুন ব্যবহারকারী হন, তবে নিচে ‘Sign up’ ক্লিক করে নতুন অ্যাকাউন্ট তৈরি করুন।",
      "পাসওয়ার্ড মনে না থাকলে ইমেইলটি লিখে পাসওয়ার্ড ফিল্ডের ওপরে ‘Forgot password?’-এ ক্লিক করুন।"
    ];
  } else if (code === 'auth/email-already-in-use') {
    titleEn = "Email Already Registered";
    titleBn = "ইমেইলটি ইতিমধ্যে ব্যবহৃত হয়েছে";
    messageEn = "An account already exists with the email address you entered.";
    messageBn = "আপনার দেওয়া ইমেইলটি দিয়ে ইতিমধ্যে একটি অ্যাকাউন্ট তৈরি করা আছে।";
    stepsEn = [
      "Switch to the Sign in page and enter your password.",
      "If you forgot your password, click 'Forgot password?' to reset it."
    ];
    stepsBn = [
      "নিচ থেকে ‘Sign in’ অপশনে ক্লিক করুন এবং পাসওয়ার্ড দিয়ে লগইন করুন।",
      "পাসওয়ার্ড মনে না থাকলে ‘Forgot password?’ লিংকে ক্লিক করে রিসেট করুন।"
    ];
  } else if (code === 'auth/weak-password') {
    titleEn = "Password Too Weak";
    titleBn = "দুর্বল পাসওয়ার্ড";
    messageEn = "The password you entered is too short or insecure.";
    messageBn = "আপনার দেওয়া পাসওয়ার্ডটি অত্যন্ত ছোট বা অনিরাপদ।";
    stepsEn = [
      "The password must be at least 6 characters long.",
      "Use a combination of upper/lowercase letters, numbers, and symbols."
    ];
    stepsBn = [
      "পাসওয়ার্ডটি অবশ্যই কমপক্ষে ৬টি অক্ষরের হতে হবে।",
      "নিরাপত্তা বাড়াতে বড় হাতের অক্ষর, ছোট হাতের অক্ষর, সংখ্যা এবং প্রতীক মিলিয়ে পাসওয়ার্ড দিন।"
    ];
  } else if (code === 'auth/invalid-email') {
    titleEn = "Invalid Email Address";
    titleBn = "অকার্যকর ইমেইল এড্রেস";
    messageEn = "The email address you entered is not formatted correctly.";
    messageBn = "আপনার দেওয়া ইমেইলের ফরমেট সঠিক নয়।";
    stepsEn = [
      "Make sure you entered your email address in a standard format (e.g., name@example.com)."
    ];
    stepsBn = [
      "আপনার ইমেইলটি সঠিক ফরমেটে লিখেছেন কিনা তা চেক করুন (যেমন: name@example.com)।"
    ];
  } else if (code === 'auth/network-request-failed') {
    titleEn = "Connection Failed";
    titleBn = "কানেকশন ব্যর্থ হয়েছে";
    messageEn = "A network error occurred. Firebase is unable to reach the servers.";
    messageBn = "একটি নেটওয়ার্ক সমস্যা হয়েছে। ফায়ারবেস সার্ভারের সাথে সংযোগ করা যাচ্ছে না।";
    stepsEn = [
      "Check your internet connection.",
      "If you are using a VPN or firewall, try disabling it temporarily."
    ];
    stepsBn = [
      "আপনার ইন্টারনেট সংযোগটি পরীক্ষা করুন।",
      "আপনি যদি কোনো ভিপিএন (VPN) ব্যবহার করে থাকেন, তবে তা সাময়িকভাবে বন্ধ করে চেষ্টা করুন।"
    ];
  } else if (code === 'auth/invalid-verification-code') {
    titleEn = "Invalid Verification Code";
    titleBn = "ভুল যাচাইকরণ কোড";
    messageEn = "The 6-digit verification code you entered is incorrect.";
    messageBn = "আপনার দেওয়া ৬ ডিজিটের যাচাইকরণ কোডটি ভুল বা মেয়াউত্তীর্ণ।";
    stepsEn = [
      "Check the SMS on your registered phone number for the correct code.",
      "Enter the 6 digits carefully without spaces.",
      "If the code has expired, click send code again to get a new one."
    ];
    stepsBn = [
      "আপনার নিবন্ধিত মোবাইল নাম্বারে আসা এসএমএসটি পুনরায় চেক করুন।",
      "যাচাইকরণ কোডটি কোনো স্পেস ছাড়া সতর্কতার সাথে লিখুন।",
      "কোডের মেয়াদ শেষ হয়ে থাকলে নতুন কোড পেতে আবার কোড পাঠান বাটনে ক্লিক করুন।"
    ];
  } else if (code === 'auth/captcha-check-failed') {
    titleEn = "reCAPTCHA Verification Failed";
    titleBn = "রীক্যাপচা যাচাইকরণ ব্যর্থ";
    messageEn = "The security check failed. This usually happens due to connection issues.";
    messageBn = "নিরাপত্তা পরীক্ষাটি সম্পন্ন করা যায়নি। সাধারণত দুর্বল ইন্টারনেট কানেকশনের জন্য এটি হয়ে থাকে।";
    stepsEn = [
      "Check your internet connection and reload the page.",
      "If you are using an adblocker or a strict private browser, disable it temporarily."
    ];
    stepsBn = [
      "আপনার ইন্টারনেট কানেকশন চেক করুন এবং পেজটি রিফ্রেশ দিন।",
      "কোনো এডব্লকার বা অতিরিক্ত সিকিউরিটি ব্রাউজার এক্সটেনশন থাকলে তা সাময়িকভাবে বন্ধ করে চেষ্টা করুন।"
    ];
  }

  return {
    code,
    titleEn,
    titleBn,
    messageEn,
    messageBn,
    stepsEn,
    stepsBn,
    rawMessage
  };
}

export default function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorDetails, setErrorDetails] = useState<FriendlyError | null>(null);
  const [lang, setLang] = useState<'bn' | 'en'>('bn');

  // Multi-Factor Authentication (MFA) States
  const [mfaResolver, setMfaResolver] = useState<any>(null);
  const [verificationId, setVerificationId] = useState<string>('');
  const [smsCode, setSmsCode] = useState<string>('');
  const [selectedHintIndex, setSelectedHintIndex] = useState<number>(0);
  const [smsSent, setSmsSent] = useState<boolean>(false);
  const [sendingSms, setSendingSms] = useState<boolean>(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorDetails(null);
    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
      }
    } catch (err: any) {
      if (err.code === 'auth/multi-factor-auth-required') {
        const resolver = getMultiFactorResolver(auth, err);
        setMfaResolver(resolver);
        setSelectedHintIndex(0);
        return;
      }
      setErrorDetails(parseFirebaseAuthError(err));
    }
  };

  const handleSendMfaSms = async () => {
    if (!mfaResolver) return;
    setErrorDetails(null);
    setSendingSms(true);
    try {
      const verifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
        size: 'invisible'
      });
      const phoneInfoOptions = {
        multiFactorHint: mfaResolver.hints[selectedHintIndex],
        session: mfaResolver.session
      };
      const phoneAuthProvider = new PhoneAuthProvider(auth);
      const vId = await phoneAuthProvider.verifyPhoneNumber(phoneInfoOptions, verifier);
      setVerificationId(vId);
      setSmsSent(true);
      setSendingSms(false);
    } catch (err: any) {
      setSendingSms(false);
      setErrorDetails(parseFirebaseAuthError(err));
    }
  };

  const handleVerifyMfaCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mfaResolver || !verificationId || !smsCode) return;
    setErrorDetails(null);
    try {
      const cred = PhoneAuthProvider.credential(verificationId, smsCode);
      const multiFactorAssertion = PhoneMultiFactorGenerator.assertion(cred);
      await mfaResolver.resolveSignIn(multiFactorAssertion);
    } catch (err: any) {
      setErrorDetails(parseFirebaseAuthError(err));
    }
  };

  const handleCancelMfa = () => {
    setMfaResolver(null);
    setVerificationId('');
    setSmsCode('');
    setSmsSent(false);
    setSendingSms(false);
    setErrorDetails(null);
  };

  const handleGoogleSignIn = async () => {
    setErrorDetails(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: any) {
      setErrorDetails(parseFirebaseAuthError(err));
    }
  };

  const handleResetPassword = async () => {
    if (!email) {
      setErrorDetails({
        code: 'local/no-email',
        titleEn: 'Email Required',
        titleBn: 'ইমেইল প্রয়োজন',
        messageEn: 'Please enter your email address first.',
        messageBn: 'অনুগ্রহ করে প্রথমে আপনার ইমেইল এড্রেসটি লিখুন।',
        stepsEn: ['Enter your email address in the field below.', 'Click "Forgot password?" again.'],
        stepsBn: ['নিচের ফিল্ডে আপনার ইমেইল এড্রেসটি লিখুন।', 'পুনরায় "Forgot password?"-এ ক্লিক করুন।'],
        rawMessage: 'Please enter your email address first.'
      });
      return;
    }
    setErrorDetails(null);
    try {
      await sendPasswordResetEmail(auth, email);
      alert(lang === 'bn' ? 'পাসওয়ার্ড রিসেট ইমেইল পাঠানো হয়েছে!' : 'Password reset email sent!');
    } catch (err: any) {
      setErrorDetails(parseFirebaseAuthError(err));
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F8F8] flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center text-[#781213] mb-6">
          <div className="w-12 h-12 rounded-xl bg-[#781213] text-white flex items-center justify-center font-bold text-xl shadow-lg">
            CB
          </div>
        </div>
        <h2 className="text-center text-2xl font-bold tracking-tight text-gray-900">
          {mfaResolver ? (lang === 'bn' ? 'দ্বি-স্তর বিশিষ্ট যাচাইকরণ' : 'Two-Step Verification') : (isLogin ? 'Sign in to your account' : 'Create a new account')}
        </h2>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow sm:rounded-2xl sm:px-10 border border-gray-100">
          {mfaResolver ? (
            <div className="space-y-6">
              {errorDetails && (
                <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm space-y-3 animate-fade-in">
                  <div className="flex justify-between items-center pb-2 border-b border-red-100">
                    <span className="font-bold text-red-800">
                      {lang === 'bn' ? errorDetails.titleBn : errorDetails.titleEn}
                    </span>
                    <div className="flex gap-1.5 text-xs bg-red-100/50 p-0.5 rounded-md">
                      <button
                        type="button"
                        onClick={() => setLang('bn')}
                        className={`px-2 py-0.5 rounded ${lang === 'bn' ? 'bg-white font-medium text-red-800 shadow-sm' : 'text-red-600 hover:text-red-800'}`}
                      >
                        বাংলা
                      </button>
                      <button
                        type="button"
                        onClick={() => setLang('en')}
                        className={`px-2 py-0.5 rounded ${lang === 'en' ? 'bg-white font-medium text-red-800 shadow-sm' : 'text-red-600 hover:text-red-800'}`}
                      >
                        EN
                      </button>
                    </div>
                  </div>
                  
                  <p className="text-red-700 leading-relaxed font-medium">
                    {lang === 'bn' ? errorDetails.messageBn : errorDetails.messageEn}
                  </p>

                  {errorDetails.stepsBn && errorDetails.stepsBn.length > 0 && (
                    <div className="bg-white p-3 rounded-lg border border-red-100 space-y-2 mt-2 shadow-sm">
                      <p className="font-semibold text-gray-700 text-xs uppercase tracking-wider">
                        {lang === 'bn' ? 'সমাধানের সহজ উপায়:' : 'How to fix this:'}
                      </p>
                      <ul className="list-decimal list-inside space-y-1.5 text-gray-600 text-xs leading-relaxed">
                        {(lang === 'bn' ? errorDetails.stepsBn : errorDetails.stepsEn).map((step: string, index: number) => (
                          <li key={index} className="pl-1">
                            <span className="font-normal text-gray-700">{step}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="text-[10px] text-red-400 font-mono pt-1 break-all">
                    Code: {errorDetails.code || 'N/A'} <br />
                    Raw Msg: {errorDetails.rawMessage}
                  </div>
                </div>
              )}

              <div className="text-center space-y-2">
                <p className="text-sm text-gray-600 leading-relaxed">
                  {lang === 'bn' 
                    ? 'আপনার অ্যাকাউন্টের সুরক্ষায় দ্বি-স্তর বিশিষ্ট যাচাইকরণ (MFA) সক্রিয় রয়েছে।' 
                    : 'To secure your account, Two-Factor Authentication is required.'}
                </p>
                <div className="p-3 bg-red-50/30 rounded-xl border border-red-100/50 text-sm font-medium text-gray-700">
                  {lang === 'bn' ? 'কোড পাঠানো হবে:' : 'Code will be sent to:'}{' '}
                  <span className="font-mono text-[#781213]">
                    {mfaResolver?.hints?.[selectedHintIndex]?.phoneNumber || 'Registered Phone'}
                  </span>
                </div>
              </div>

              {!smsSent ? (
                <div className="space-y-4">
                  {(mfaResolver?.hints?.length || 0) > 1 && (
                    <div className="space-y-2">
                      <Label>{lang === 'bn' ? 'ফোন নাম্বার নির্বাচন করুন' : 'Select Phone Number'}</Label>
                      <select 
                        value={selectedHintIndex} 
                        onChange={(e) => setSelectedHintIndex(parseInt(e.target.value))}
                        className="w-full h-10 px-3 rounded-md border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#781213]"
                      >
                        {mfaResolver.hints.map((hint: any, i: number) => (
                          <option key={i} value={i}>
                            {hint.displayName || hint.phoneNumber}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <Button 
                    type="button" 
                    onClick={handleSendMfaSms} 
                    disabled={sendingSms} 
                    className="w-full h-10 bg-[#781213] hover:bg-[#5d0e0f] text-white font-medium animate-pulse"
                  >
                    {sendingSms 
                      ? (lang === 'bn' ? 'কোড পাঠানো হচ্ছে...' : 'Sending code...') 
                      : (lang === 'bn' ? 'যাচাইকরণ কোড পাঠান' : 'Send Verification Code')}
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleVerifyMfaCode} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="smsCode">{lang === 'bn' ? '৬ সংখ্যার যাচাইকরণ কোড' : '6-digit Verification Code'}</Label>
                    <Input
                      id="smsCode"
                      type="text"
                      required
                      placeholder="e.g. 123456"
                      value={smsCode}
                      onChange={(e) => setSmsCode(e.target.value)}
                      className="text-center font-mono tracking-widest text-lg focus:ring-[#781213]"
                      maxLength={6}
                    />
                  </div>

                  <Button type="submit" className="w-full h-10 bg-[#781213] hover:bg-[#5d0e0f] text-white font-medium">
                    {lang === 'bn' ? 'যাচাই করুন এবং সাইন ইন করুন' : 'Verify & Sign In'}
                  </Button>

                  <div className="text-center pt-2">
                    <button 
                      type="button" 
                      onClick={() => { setSmsSent(false); setSmsCode(''); }}
                      className="text-xs text-[#781213] hover:underline font-semibold"
                    >
                      {lang === 'bn' ? 'কোড পাননি? আবার পাঠান' : "Didn't receive code? Resend"}
                    </button>
                  </div>
                </form>
              )}

              <div className="pt-4 border-t border-gray-100 flex justify-center">
                <button 
                  type="button" 
                  onClick={handleCancelMfa} 
                  className="text-sm font-medium text-gray-500 hover:text-gray-700 hover:underline"
                >
                  {lang === 'bn' ? 'লগইন এ ফিরে যান' : 'Back to Sign in'}
                </button>
              </div>

              {/* recaptcha container div for firebase */}
              <div id="recaptcha-container"></div>
            </div>
          ) : (
            <>
              <form className="space-y-6" onSubmit={handleSubmit}>
            {errorDetails && (
              <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm space-y-3 animate-fade-in">
                <div className="flex justify-between items-center pb-2 border-b border-red-100">
                  <span className="font-bold text-red-800">
                    {lang === 'bn' ? errorDetails.titleBn : errorDetails.titleEn}
                  </span>
                  <div className="flex gap-1.5 text-xs bg-red-100/50 p-0.5 rounded-md">
                    <button
                      type="button"
                      onClick={() => setLang('bn')}
                      className={`px-2 py-0.5 rounded ${lang === 'bn' ? 'bg-white font-medium text-red-800 shadow-sm' : 'text-red-600 hover:text-red-800'}`}
                    >
                      বাংলা
                    </button>
                    <button
                      type="button"
                      onClick={() => setLang('en')}
                      className={`px-2 py-0.5 rounded ${lang === 'en' ? 'bg-white font-medium text-red-800 shadow-sm' : 'text-red-600 hover:text-red-800'}`}
                    >
                      EN
                    </button>
                  </div>
                </div>
                
                <p className="text-red-700 leading-relaxed font-medium">
                  {lang === 'bn' ? errorDetails.messageBn : errorDetails.messageEn}
                </p>

                {errorDetails.stepsBn && errorDetails.stepsBn.length > 0 && (
                  <div className="bg-white p-3 rounded-lg border border-red-100 space-y-2 mt-2 shadow-sm">
                    <p className="font-semibold text-gray-700 text-xs uppercase tracking-wider">
                      {lang === 'bn' ? 'সমাধানের সহজ উপায়:' : 'How to fix this:'}
                    </p>
                    <ul className="list-decimal list-inside space-y-1.5 text-gray-600 text-xs leading-relaxed">
                      {(lang === 'bn' ? errorDetails.stepsBn : errorDetails.stepsEn).map((step: string, index: number) => (
                        <li key={index} className="pl-1">
                          <span className="font-normal text-gray-700">{step}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="text-[10px] text-red-400 font-mono pt-1 break-all">
                  Code: {errorDetails.code || 'N/A'} <br />
                  Raw Msg: {errorDetails.rawMessage}
                </div>
              </div>
            )}
            
            <div className="space-y-2">
              <Label htmlFor="email">Email address</Label>
              <Input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                {isLogin && (
                  <button type="button" onClick={handleResetPassword} className="text-sm font-medium text-[#781213] hover:underline">
                    Forgot password?
                  </button>
                )}
              </div>
              <Input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <Button type="submit" className="w-full h-10">
              {isLogin ? 'Sign in' : 'Sign up'}
            </Button>
          </form>

          <div className="mt-6">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-200" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="bg-white px-2 text-gray-500">Or continue with</span>
              </div>
            </div>

            <div className="mt-6">
              <Button type="button" variant="outline" className="w-full h-10" onClick={handleGoogleSignIn}>
                <svg className="h-5 w-5 mr-2" viewBox="0 0 24 24">
                  <path
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    fill="#4285F4"
                  />
                  <path
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    fill="#34A853"
                  />
                  <path
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    fill="#FBBC05"
                  />
                  <path
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    fill="#EA4335"
                  />
                  <path d="M1 1h22v22H1z" fill="none" />
                </svg>
                Google
              </Button>
            </div>
          </div>

          <div className="mt-6 text-center text-sm">
            <span className="text-gray-500">
              {isLogin ? "Don't have an account? " : "Already have an account? "}
            </span>
            <button
              onClick={() => setIsLogin(!isLogin)}
              className="font-medium text-[#781213] hover:underline"
            >
              {isLogin ? 'Sign up' : 'Sign in'}
            </button>
          </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
