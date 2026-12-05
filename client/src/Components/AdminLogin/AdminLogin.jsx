import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Droplets, Loader2, Lock } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { z } from "zod";
import { extractApiErrorMessage } from "../../ApiConfig";
import { useAuth } from "../../context/AuthContext";
import "./AdminLogin.css";

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid admin email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export function AdminLogin() {
  const { admin, login } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  if (admin) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  const onSubmit = async (values) => {
    setServerError("");
    try {
      await login(values.email, values.password);
      navigate("/admin/dashboard", { replace: true });
    } catch (err) {
      setServerError(extractApiErrorMessage(err, "Invalid login credentials."));
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-slate-100 px-4 py-12">
      <div className="mx-auto w-full max-w-md">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-sky-800 hover:text-sky-950"
        >
          <ArrowLeft className="h-4 w-4" />
          Return to Public Website
        </Link>

        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl">
          <div className="ws-admin-login-header px-6 py-7 text-white">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 text-sky-200">
                <Droplets className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-xl font-extrabold">Admin Portal Sign In</h1>
                <p className="text-xs text-sky-200">
                  Manage categories, products, leads, and QR settings
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5 p-6 sm:p-7">
            {serverError ? (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800"
              >
                {serverError}
              </div>
            ) : null}

            <div>
              <label htmlFor="admin-email" className="block text-sm font-bold text-slate-800">
                Admin Email
              </label>
              <input
                id="admin-email"
                type="email"
                autoComplete="email"
                placeholder="admin@yourdomain.com"
                {...register("email")}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm focus:border-sky-600 focus:outline-none"
              />
              {errors.email ? (
                <p className="mt-1 text-xs font-medium text-rose-600">{errors.email.message}</p>
              ) : null}
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-sm font-bold text-slate-800">
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••••••"
                {...register("password")}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm focus:border-sky-600 focus:outline-none"
              />
              {errors.password ? (
                <p className="mt-1 text-xs font-medium text-rose-600">{errors.password.message}</p>
              ) : null}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-700 px-5 py-3 text-sm font-bold text-white shadow-md hover:bg-sky-800 disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4" />
                  Sign In to Dashboard
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
