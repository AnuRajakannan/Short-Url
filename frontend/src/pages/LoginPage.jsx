import { Link, useLocation, useNavigate } from "react-router-dom";
import AuthForm from "@/features/auth/components/AuthForm";
import { useLogin } from "@/features/auth/hooks/useAuth";
import AuthLayout from "@/layouts/AuthLayout";

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const login = useLogin();
  // ProtectedRoute remembers where the user was heading.
  const from = location.state?.from ?? "/";

  return (
    <AuthLayout
      title="Welcome back"
      description="Sign in to manage your short links."
      footer={<>No account? <Link to="/register" className="font-medium text-primary underline-offset-4 hover:underline">Create one</Link></>}
    >
      <AuthForm mode="login" mutation={login} onSuccess={() => navigate(from, { replace: true })} />
    </AuthLayout>
  );
}
