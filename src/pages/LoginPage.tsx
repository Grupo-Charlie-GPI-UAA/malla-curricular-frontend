import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  HelpCircle,
  Lock,
  LogIn,
  Mail,
} from 'lucide-react';
import { useAuth } from '../context/authContextStore';
import { useToast } from '../context/toastContextStore';
import { getErrorMessage } from '../services/api';

interface LoginPageProps {
  onOpenManual: () => void;
}

export function LoginPage({ onOpenManual }: LoginPageProps) {
  const { isAuthenticated, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!email.trim() || !password) {
      setErrorMsg('Ingrese su correo electrónico y contraseña.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await login({
        email: email.trim(),
        password,
      });
      toast.success(
        `Bienvenido, ${user.nombre_completo} (${user.rol?.nombre ?? 'Usuario'}).`,
        'Acceso autorizado',
      );
      navigate('/', { replace: true });
    } catch (err) {
      const message = getErrorMessage(
        err,
        'No se pudo iniciar sesión. Verifique sus credenciales.',
      );
      setErrorMsg(message);
      toast.error(message, 'Error de autenticación');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-page__topbar">
        <div className="login-page__brand-chip">
          <GraduationCap size={24} />
          <span>Universidad Autónoma de Asunción · UAA</span>
        </div>

        <button
          type="button"
          className="f1-button"
          onClick={onOpenManual}
          title="Abrir Manual de Usuario Contextual (F1)"
        >
          <HelpCircle size={16} />
          <span className="f1-button__kbd">F1</span>
          <span>Manual de Usuario</span>
        </button>
      </div>

      <div className="login-page__center">
        <div className="login-card">
          <div className="login-card__hero">
            <div>
              <div className="login-card__hero-badge">
                <BookOpen size={15} />
                <span>Incremento 1 · Gestión Académica</span>
              </div>
              <h1>Software de Gestión de Malla Curricular</h1>
              <p>
                Plataforma institucional para la administración integral de
                usuarios, facultades, carreras, planes de estudio, asignaturas y
                estructura semestral de la UAA.
              </p>
            </div>

            <ul className="login-card__features">
              <li>
                <CheckCircle2 size={16} color="#93c5fd" />
                <span>Módulo 1: Control de Acceso (Roles y Usuarios)</span>
              </li>
              <li>
                <CheckCircle2 size={16} color="#93c5fd" />
                <span>
                  Módulo 2: Estructura Académica (Facultades, Carreras y Planes)
                </span>
              </li>
              <li>
                <CheckCircle2 size={16} color="#93c5fd" />
                <span>
                  Módulo 3: Asignaturas y Malla Semestral por Plan de Estudio
                </span>
              </li>
            </ul>
          </div>

          <div className="login-card__form-panel">
            <div className="login-card__form-header">
              <h2>Iniciar Sesión</h2>
              <p>Ingrese sus credenciales institucionales para continuar.</p>
            </div>

            <form className="login-form" onSubmit={handleSubmit} noValidate>
              {errorMsg && (
                <div className="alert alert--error" role="alert">
                  <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="form-group">
                <label className="form-label" htmlFor="login-email">
                  Correo electrónico <span className="form-label__req">*</span>
                </label>
                <div className="search-input-wrap" style={{ maxWidth: '100%' }}>
                  <Mail size={16} className="search-input-wrap__icon" />
                  <input
                    id="login-email"
                    type="email"
                    className="form-control"
                    placeholder="usuario@uaa.edu.py"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    autoFocus
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="login-password">
                  Contraseña <span className="form-label__req">*</span>
                </label>
                <div className="password-wrap">
                  <div
                    className="search-input-wrap"
                    style={{ maxWidth: '100%' }}
                  >
                    <Lock size={16} className="search-input-wrap__icon" />
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      className="form-control"
                      placeholder="Ingrese su contraseña"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete="current-password"
                      required
                    />
                  </div>
                  <button
                    type="button"
                    className="password-wrap__toggle"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'
                    }
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="btn btn--primary btn--lg btn--full"
                disabled={submitting}
                style={{ marginTop: 6 }}
              >
                <LogIn size={18} />
                <span>
                  {submitting ? 'Verificando acceso...' : 'Iniciar Sesión'}
                </span>
              </button>
            </form>

            <div className="login-card__footer-note">
              <span>
                ¿Necesita ayuda? Pulse <kbd>F1</kbd> en cualquier momento.
              </span>
              <span>UAA · {new Date().getFullYear()}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
