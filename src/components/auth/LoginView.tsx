"use client";

import React, { useState, useEffect } from "react";
import {
  Lock,
  User,
  Wrench,
  Shield,
  Eye,
  EyeOff,
  LogIn,
  UserPlus,
  Mail,
  KeyRound,
  ArrowLeft,
  CheckCircle2,
} from "lucide-react";
import { AuthUser } from "@/types/database";
import {
  loginWithCredentials,
  registerWithCredentials,
  requestPasswordReset,
  updateUserPassword,
} from "@/lib/auth-service";

type AuthViewMode = "login" | "register" | "forgot" | "update-password";

interface LoginViewProps {
  onLoginSuccess: (user: AuthUser) => void;
  initialMode?: AuthViewMode;
  onRecoveryComplete?: () => void;
}

function getErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export default function LoginView({
  onLoginSuccess,
  initialMode = "login",
  onRecoveryComplete,
}: LoginViewProps) {
  const [viewMode, setViewMode] = useState<AuthViewMode>(initialMode);
  const [name, setName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Detectar si el enlace de recuperación en la URL expiró o falló
  useEffect(() => {
    if (typeof window === "undefined") return;
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const searchParams = new URLSearchParams(window.location.search);
    const errorCode = hashParams.get("error_code") || searchParams.get("error_code");
    const errorDesc = hashParams.get("error_description") || searchParams.get("error_description");

    if (errorCode || errorDesc) {
      window.history.replaceState(null, "", window.location.pathname);
      const timer = setTimeout(() => {
        setErrorMsg(
          errorCode === "otp_expired"
            ? "El enlace de recuperación expiró o ya fue utilizado. Solicita uno nuevo."
            : "El enlace de recuperación no es válido. Solicita uno nuevo."
        );
        setViewMode("forgot");
      }, 0);
      return () => clearTimeout(timer);
    }
  }, []);

  const switchMode = (nextMode: AuthViewMode) => {
    setViewMode(nextMode);
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (viewMode === "forgot") {
      if (!identifier.trim() || !identifier.includes("@")) {
        setErrorMsg("Ingresa un correo electrónico válido (ej. tecnico@gmail.com).");
        return;
      }
      setLoading(true);
      try {
        await requestPasswordReset(identifier);
        setSuccessMsg(
          "Enlace enviado. Revisa la bandeja de entrada o carpeta de spam de tu correo para restablecer tu contraseña."
        );
      } catch (err: unknown) {
        setErrorMsg(getErrorMessage(err, "No se pudo enviar el correo de recuperación."));
      } finally {
        setLoading(false);
      }
      return;
    }

    if (viewMode === "update-password") {
      if (password.trim().length < 6) {
        setErrorMsg("La nueva contraseña debe tener al menos 6 caracteres.");
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg("Las contraseñas no coinciden.");
        return;
      }
      setLoading(true);
      try {
        const user = await updateUserPassword(password);
        if (typeof window !== "undefined") {
          window.history.replaceState(null, "", window.location.pathname);
        }
        onRecoveryComplete?.();
        if (user) {
          onLoginSuccess(user);
        } else {
          setSuccessMsg("Contraseña actualizada con éxito. Ya puedes iniciar sesión.");
          setPassword("");
          setConfirmPassword("");
          setViewMode("login");
        }
      } catch (err: unknown) {
        setErrorMsg(getErrorMessage(err, "No se pudo actualizar la contraseña."));
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!identifier.trim() || !password.trim()) {
      setErrorMsg("Por favor ingresa usuario y contraseña.");
      return;
    }

    if (viewMode === "register" && !name.trim()) {
      setErrorMsg("Por favor ingresa tu nombre y apellido.");
      return;
    }

    setLoading(true);
    try {
      if (viewMode === "register") {
        const user = await registerWithCredentials(name, identifier, password);
        onLoginSuccess(user);
      } else {
        const user = await loginWithCredentials(identifier, password);
        onLoginSuccess(user);
      }
    } catch (err: unknown) {
      setErrorMsg(getErrorMessage(err, "Error al autenticar. Verifica tus datos."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8 bg-zinc-950 text-zinc-100">
      <div className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        {/* Luces sutiles de fondo */}
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Encabezado */}
        <div className="text-center mb-6 relative">
          <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-blue-600/25">
            {viewMode === "forgot" || viewMode === "update-password" ? (
              <KeyRound className="w-7 h-7 stroke-[2.2]" />
            ) : (
              <Wrench className="w-7 h-7 stroke-[2.2]" />
            )}
          </div>
          <h1 className="text-2xl font-black tracking-tight text-white">
            {viewMode === "forgot"
              ? "Recuperar Contraseña"
              : viewMode === "update-password"
              ? "Nueva Contraseña"
              : "AutoHoras"}
          </h1>
          <p className="text-xs text-zinc-400 mt-1">
            {viewMode === "forgot"
              ? "Te enviaremos un enlace seguro a tu correo"
              : viewMode === "update-password"
              ? "Elige una nueva contraseña para tu cuenta"
              : "Registro de horas de trabajo en vehículos"}
          </p>
        </div>

        {/* Alerta de Error */}
        {errorMsg && (
          <div className="mb-4 p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs text-center font-medium animate-in fade-in">
            {errorMsg}
          </div>
        )}

        {/* Alerta de Éxito */}
        {successMsg && (
          <div className="mb-4 p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs text-center font-medium animate-in fade-in flex flex-col items-center gap-1.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {viewMode === "register" && (
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                Nombre y Apellido
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej. Roberto Gómez"
                  className="w-full pl-10 pr-4 py-3 bg-zinc-950 border border-zinc-800 rounded-2xl text-sm text-zinc-100 focus:border-blue-500 focus:outline-none placeholder:text-zinc-600 transition-colors"
                />
              </div>
            </div>
          )}

          {(viewMode === "login" || viewMode === "register" || viewMode === "forgot") && (
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                {viewMode === "forgot" ? "Correo Electrónico" : "Usuario o Correo"}
              </label>
              <div className="relative">
                {viewMode === "forgot" ? (
                  <Mail className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                ) : (
                  <User className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                )}
                <input
                  type={viewMode === "forgot" ? "email" : "text"}
                  required
                  autoCapitalize="none"
                  autoCorrect="off"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={
                    viewMode === "forgot"
                      ? "tecnico@gmail.com"
                      : "Ej. roberto o tecnico@taller.com"
                  }
                  className="w-full pl-10 pr-4 py-3 bg-zinc-950 border border-zinc-800 rounded-2xl text-sm text-zinc-100 focus:border-blue-500 focus:outline-none placeholder:text-zinc-600 transition-colors"
                />
              </div>
            </div>
          )}

          {(viewMode === "login" || viewMode === "register" || viewMode === "update-password") && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400">
                  {viewMode === "update-password" ? "Nueva Contraseña" : "Contraseña"}
                </label>
                {viewMode === "login" && (
                  <button
                    type="button"
                    onClick={() => switchMode("forgot")}
                    className="text-[11px] text-blue-400 hover:text-blue-300 font-semibold cursor-pointer transition-colors"
                  >
                    ¿Olvidaste tu contraseña?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={viewMode === "update-password" ? 6 : 4}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    viewMode === "update-password"
                      ? "Mínimo 6 caracteres"
                      : "Introduce tu contraseña"
                  }
                  className="w-full pl-10 pr-11 py-3 bg-zinc-950 border border-zinc-800 rounded-2xl text-sm text-zinc-100 focus:border-blue-500 focus:outline-none placeholder:text-zinc-600 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 p-1"
                  title={showPassword ? "Ocultar contraseña" : "Ver contraseña"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          {viewMode === "update-password" && (
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                Confirmar Nueva Contraseña
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repite la nueva contraseña"
                  className="w-full pl-10 pr-4 py-3 bg-zinc-950 border border-zinc-800 rounded-2xl text-sm text-zinc-100 focus:border-blue-500 focus:outline-none placeholder:text-zinc-600 transition-colors"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-black text-sm tracking-wide shadow-lg shadow-blue-600/25 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-50 mt-2 flex items-center justify-center gap-2"
          >
            {loading ? (
              <span>Procesando...</span>
            ) : viewMode === "forgot" ? (
              <>
                <Mail className="w-4 h-4" />
                <span>ENVIAR ENLACE DE RECUPERACIÓN</span>
              </>
            ) : viewMode === "update-password" ? (
              <>
                <KeyRound className="w-4 h-4" />
                <span>GUARDAR NUEVA CONTRASEÑA</span>
              </>
            ) : viewMode === "register" ? (
              <>
                <UserPlus className="w-4 h-4" />
                <span>REGISTRAR Y ENTRAR</span>
              </>
            ) : (
              <>
                <LogIn className="w-4 h-4" />
                <span>INICIAR SESIÓN</span>
              </>
            )}
          </button>
        </form>

        {/* Navegación secundaria */}
        <div className="mt-5 pt-4 border-t border-zinc-800/80 text-center space-y-2">
          {viewMode === "forgot" || viewMode === "update-password" ? (
            <button
              type="button"
              onClick={() => {
                onRecoveryComplete?.();
                switchMode("login");
              }}
              className="text-xs text-blue-400 hover:text-blue-300 font-semibold cursor-pointer transition-colors inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Volver a Iniciar Sesión</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => switchMode(viewMode === "register" ? "login" : "register")}
              className="text-xs text-blue-400 hover:text-blue-300 font-semibold cursor-pointer transition-colors"
            >
              {viewMode === "register"
                ? "¿Ya tienes cuenta? Iniciar Sesión aquí"
                : "¿Nuevo técnico? Crea tu cuenta con contraseña aquí"}
            </button>
          )}
        </div>

        <div className="mt-4 text-center text-[11px] text-zinc-500 flex items-center justify-center gap-1.5">
          <Shield className="w-3.5 h-3.5 text-zinc-500" />
          <span>Acceso seguro • Taller Automotriz</span>
        </div>
      </div>
    </div>
  );
}
