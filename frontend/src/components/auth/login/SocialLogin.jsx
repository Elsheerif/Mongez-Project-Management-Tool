import SocialAuthButtons from "../shared/SocialAuthButtons";

const SocialLogin = () => {
  return (
    <div className="space-y-3">
      <SocialAuthButtons providers={["google"]} />
    </div>
  );
};

export default SocialLogin;
