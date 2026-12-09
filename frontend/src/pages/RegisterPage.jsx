import { Link, useNavigate } from "react-router-dom";
import AuthForm from "@/features/auth/components/AuthForm";
import { useRegister } from "@/features/auth/hooks/useAuth";
import AuthLayout from "@/layouts/AuthLayout";

export default function RegisterPage() {
  const navigate = useNavigate();
  const register = useRegister();

  return (
    <AuthLayout
      title="Create your account"
      description="Your links stay private to your account."
      footer={<>Already registered? <Link to="/login" className="font-medium text-primary underline-offset-4 hover:underline">Sign in</Link></>}
    >
      <AuthForm mode="register" mutation={register} onSuccess={() => navigate("/", { replace: true })} />
    </AuthLayout>
  );
}
