import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  BookOpen,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  Mail,
} from 'lucide-react';
import uaaLogo from '../assets/logo-uaa-institucional.png.png';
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
      <main className="login-page__main">
        <section className="login-card" aria-label="Inicio de sesión">
          <div className="login-card__identity">
            <img
              src={uaaLogo}
              alt="Escudo de la Universidad Autónoma de Asunción"
              className="login-card__crest"
            />
            <h1 className="login-card__institution">
              Universidad Autónoma de Asunción
            </h1>
            <p className="login-card__system">Gestión de Malla Curricular</p>
          </div>

          <div className="login-card__heading">
            <h2>Iniciar Sesión</h2>
            <p>Ingrese con su correo institucional y contraseña.</p>
          </div>

          <form className="login-form" onSubmit={handleSubmit} noValidate>
            {errorMsg && (
              <div className="alert alert--error" role="alert">
                <AlertCircle
                  size={18}
                  style={{ flexShrink: 0, marginTop: 1 }}
                />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="login-email">
                Correo electrónico <span className="form-label__req">*</span>
              </label>
              <div className="search-input-wrap" style={{ maxWidth: '100%' }}>
                <Mail size={17} className="search-input-wrap__icon" />
                <input
                  id="login-email"
                  type="email"
                  inputMode="email"
                  className="form-control"
                  placeholder="usuario@uaa.edu.py"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  autoCapitalize="none"
                  autoCorrect="off"
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="login-password">
                Contraseña <span className="form-label__req">*</span>
              </label>
              <div className="password-wrap">
                <div className="search-input-wrap" style={{ maxWidth: '100%' }}>
                  <Lock size={17} className="search-input-wrap__icon" />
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
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn--primary btn--lg btn--full"
              disabled={submitting}
              style={{ marginTop: 4 }}
            >
              <LogIn size={18} />
              <span>
                {submitting ? 'Verificando acceso...' : 'Iniciar Sesión'}
              </span>
            </button>
          </form>

          <div className="login-card__manual-section">
            <button
              type="button"
              className="login-card__manual-btn"
              onClick={onOpenManual}
            >
              <BookOpen size={16} />
              <span>Manual de Usuario</span>
            </button>
            <p className="login-card__shortcut-note">
              En escritorio también puede pulsar <kbd>F1</kbd> en cualquier
              pantalla.
            </p>
          </div>
        </section>
      </main>

      <footer className="login-page__footer">
        Universidad Autónoma de Asunción — Paraguay · {new Date().getFullYear()}
      </footer>
    </div>
  );
}
