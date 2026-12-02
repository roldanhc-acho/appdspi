import { useEffect, useState } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { supabase } from "@/lib/supabase"
import { Mail, Lock, Loader2, KeyRound, ArrowLeft, User } from "lucide-react"
import { useAuth } from "@/contexts/AuthContext"

type AuthMode = "login" | "register" | "forgot" | "reset"

export default function Login() {
    const [searchParams] = useSearchParams()
    const [mode, setMode] = useState<AuthMode>(() =>
        searchParams.get("mode") === "reset" ? "reset" : "login"
    )
    const [fullName, setFullName] = useState("")
    const [email, setEmail] = useState("")
    const [currentPassword, setCurrentPassword] = useState("")
    const [password, setPassword] = useState("")
    const [confirmPassword, setConfirmPassword] = useState("")
    const [loading, setLoading] = useState(false)
    const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(() =>
        searchParams.get("confirmed") === "1"
            ? {
                type: "success",
                text: "¡Correo confirmado con éxito! Si un administrador ya habilitó tu cuenta, podés iniciar sesión.",
            }
            : null
    )
    const { session } = useAuth()
    const navigate = useNavigate()

    useEffect(() => {
        if (searchParams.get("mode") === "reset") {
            setMode("reset")
        }
    }, [searchParams])

    useEffect(() => {
        const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
            if (event === "PASSWORD_RECOVERY") {
                setMode("reset")
                setMessage(null)
            }
        })
        return () => subscription.unsubscribe()
    }, [])

    const switchMode = (nextMode: AuthMode) => {
        setMode(nextMode)
        setMessage(null)
        setCurrentPassword("")
        setPassword("")
        setConfirmPassword("")
    }

    const handleAuth = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)
        setMessage(null)

        try {
            if (mode === "reset") {
                if (password.length < 6) {
                    setMessage({ type: "error", text: "La contraseña debe tener al menos 6 caracteres." })
                    return
                }
                if (password !== confirmPassword) {
                    setMessage({ type: "error", text: "Las contraseñas no coinciden." })
                    return
                }

                // Si no hay sesión activa (ej. cambio directo sin link de email), validar contraseña actual primero
                if (!session) {
                    if (!email.trim() || !currentPassword) {
                        setMessage({ type: "error", text: "Ingresá tu email y tu contraseña actual." })
                        return
                    }
                    const { error: signInError } = await supabase.auth.signInWithPassword({
                        email: email.trim(),
                        password: currentPassword,
                    })
                    if (signInError) {
                        setMessage({ type: "error", text: "Email o contraseña actual incorrectos." })
                        return
                    }
                }

                const { error } = await supabase.auth.updateUser({ password })
                if (error) {
                    setMessage({ type: "error", text: error.message })
                } else {
                    setMessage({ type: "success", text: "¡Contraseña actualizada con éxito!" })
                    setCurrentPassword("")
                    setPassword("")
                    setConfirmPassword("")
                    setTimeout(() => switchMode("login"), 2000)
                }
                return
            }

            if (mode === "forgot") {
                const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
                    redirectTo: `${window.location.origin}/login?mode=reset`,
                })
                if (error) {
                    setMessage({ type: "error", text: error.message })
                } else {
                    setMessage({
                        type: "success",
                        text: "Si el correo está registrado, te enviamos un enlace para restablecer tu contraseña. Revisá tu bandeja de entrada o spam.",
                    })
                }
                return
            }

            if (mode === "register") {
                if (!fullName.trim()) {
                    setMessage({ type: "error", text: "Ingresá tu nombre completo." })
                    return
                }
                if (password.length < 6) {
                    setMessage({ type: "error", text: "La contraseña debe tener al menos 6 caracteres." })
                    return
                }
                if (password !== confirmPassword) {
                    setMessage({ type: "error", text: "Las contraseñas no coinciden." })
                    return
                }

                const { data, error } = await supabase.auth.signUp({
                    email: email.trim(),
                    password,
                    options: {
                        data: { full_name: fullName.trim() },
                        emailRedirectTo: `${window.location.origin}/login`,
                    },
                })

                if (error) {
                    setMessage({ type: "error", text: error.message })
                } else {
                    // Cerrar sesión automática si estuviera activa: el administrador debe completar el alta y activación
                    if (data.session) {
                        await supabase.auth.signOut()
                    }
                    setMessage({
                        type: "success",
                        text: data.session
                            ? "¡Registro recibido! Un administrador completará tu configuración y habilitará tu cuenta para que puedas ingresar."
                            : "¡Registro recibido! Confirmá tu correo electrónico y aguardá a que un administrador habilite y configure tu cuenta.",
                    })
                    setFullName("")
                    setPassword("")
                    setConfirmPassword("")
                }
                return
            }

            // mode === "login"
            const { error } = await supabase.auth.signInWithPassword({
                email: email.trim(),
                password,
            })

            if (error) {
                setMessage({ type: "error", text: error.message })
            } else {
                navigate("/")
            }
        } finally {
            setLoading(false)
        }
    }

    const headingByMode: Record<AuthMode, { title: string; subtitle: string }> = {
        login: {
            title: "Iniciar Sesión",
            subtitle: "Ingresa tus credenciales para acceder al sistema",
        },
        register: {
            title: "Crear Cuenta",
            subtitle: "Registrate y un administrador completará tu alta en el sistema",
        },
        forgot: {
            title: "Recuperar Contraseña",
            subtitle: "Solicitá un enlace por correo o cambiá tu contraseña directamente",
        },
        reset: {
            title: "Cambiar Contraseña",
            subtitle: session
                ? "Ingresá tu nueva contraseña para actualizarla"
                : "Validá tu contraseña actual para establecer una nueva",
        },
    }

    const submitLabelByMode: Record<AuthMode, string> = {
        login: "Iniciar Sesión",
        register: "Registrarse",
        forgot: "Enviar enlace de recuperación",
        reset: "Actualizar Contraseña",
    }

    return (
        <div className="flex min-h-screen w-full bg-slate-900">
            {/* Left Panel - Info & Branding */}
            <div className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 relative bg-slate-900 text-white">
                <div className="relative z-10">
                    <div className="flex items-center gap-2 mb-20">
                        <div className="h-56 w-auto bg-slate-950/40 border border-slate-800/80 rounded-lg flex items-center justify-center p-4">
                            <img src="/logo.svg" alt="DSPI Logo" className="h-full w-auto object-contain" />
                        </div>
                    </div>

                    <h1 className="text-5xl font-bold leading-tight mb-6">
                        Sistema de Gestión <br />
                        de Horas y Proyectos
                    </h1>

                    <p className="text-lg text-slate-400 max-w-lg leading-relaxed">
                        Administra tu tiempo, proyectos y equipo de manera eficiente.
                        Control total sobre jornadas, vacaciones y productividad.
                    </p>
                </div>

                <div className="relative z-10 text-sm text-slate-500">
                    © 2026 DSPI &nbsp;•&nbsp; Todos los derechos reservados
                </div>
            </div>

            {/* Right Panel - Auth Form */}
            <div className="w-full lg:w-1/2 flex items-center justify-center bg-white p-8">
                <div className="w-full max-w-md space-y-6">
                    <div className="text-center space-y-2">
                        <h2 className="text-3xl font-bold text-slate-900">
                            {headingByMode[mode].title}
                        </h2>
                        <p className="text-slate-500 text-sm">
                            {headingByMode[mode].subtitle}
                        </p>
                    </div>

                    {mode !== "login" && (
                        <div className="flex items-center gap-3">
                            <button
                                type="button"
                                onClick={() => switchMode("login")}
                                className="p-2 hover:bg-slate-100 rounded-full transition-colors"
                            >
                                <ArrowLeft className="h-5 w-5 text-slate-600" />
                            </button>
                            <span className="text-sm font-medium text-slate-600">
                                Volver al inicio de sesión
                            </span>
                        </div>
                    )}

                    {message && (
                        <div
                            className={`p-4 rounded-lg text-sm ${
                                message.type === "success"
                                    ? "bg-green-50 text-green-700 border border-green-200"
                                    : "bg-red-50 text-red-700 border border-red-200"
                            }`}
                        >
                            {message.text}
                        </div>
                    )}

                    <form onSubmit={handleAuth} className="space-y-4">
                        {mode === "register" && (
                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-slate-700">Nombre Completo</label>
                                <div className="relative">
                                    <User className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
                                    <input
                                        type="text"
                                        required
                                        placeholder="Juan Pérez"
                                        value={fullName}
                                        onChange={(e) => setFullName(e.target.value)}
                                        className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all placeholder:text-slate-400 text-slate-900"
                                    />
                                </div>
                            </div>
                        )}

                        {(mode !== "reset" || !session) && (
                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-slate-700">Email</label>
                                <div className="relative">
                                    <Mail className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
                                    <input
                                        type="email"
                                        required
                                        placeholder="tu@email.com"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all placeholder:text-slate-400 text-slate-900"
                                    />
                                </div>
                            </div>
                        )}

                        {mode === "reset" && !session && (
                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-slate-700">Contraseña Actual</label>
                                <div className="relative">
                                    <Lock className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
                                    <input
                                        type="password"
                                        required
                                        placeholder="••••••••"
                                        value={currentPassword}
                                        onChange={(e) => setCurrentPassword(e.target.value)}
                                        className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all placeholder:text-slate-400 text-slate-900"
                                    />
                                </div>
                            </div>
                        )}

                        {mode !== "forgot" && (
                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <label className="text-sm font-semibold text-slate-700">
                                        {mode === "reset" ? "Nueva Contraseña" : "Contraseña"}
                                    </label>
                                    {mode === "login" && (
                                        <button
                                            type="button"
                                            onClick={() => switchMode("forgot")}
                                            className="text-xs font-medium text-[#E50914] hover:underline"
                                        >
                                            ¿Olvidaste tu contraseña?
                                        </button>
                                    )}
                                </div>
                                <div className="relative">
                                    <Lock className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
                                    <input
                                        type="password"
                                        required
                                        minLength={6}
                                        placeholder="••••••••"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all placeholder:text-slate-400 text-slate-900"
                                    />
                                </div>
                            </div>
                        )}

                        {(mode === "register" || mode === "reset") && (
                            <div className="space-y-2">
                                <label className="text-sm font-semibold text-slate-700">
                                    {mode === "reset" ? "Confirmar Nueva Contraseña" : "Confirmar Contraseña"}
                                </label>
                                <div className="relative">
                                    <Lock className="absolute left-3 top-3 h-5 w-5 text-slate-400" />
                                    <input
                                        type="password"
                                        required
                                        minLength={6}
                                        placeholder="••••••••"
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all placeholder:text-slate-400 text-slate-900"
                                    />
                                </div>
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className={`w-full ${
                                mode === "reset" || mode === "forgot"
                                    ? "bg-blue-600 hover:bg-blue-700 shadow-blue-600/20"
                                    : "bg-[#E50914] hover:bg-[#b8070f] shadow-red-600/20"
                            } text-white font-semibold py-2.5 rounded-lg transition-all transform active:scale-[0.98] disabled:opacity-70 disabled:pointer-events-none flex items-center justify-center gap-2 shadow-lg`}
                        >
                            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                            {submitLabelByMode[mode]}
                        </button>

                        {mode === "login" && (
                            <div className="pt-2 text-center text-sm text-slate-600">
                                ¿No tenés cuenta?{" "}
                                <button
                                    type="button"
                                    onClick={() => switchMode("register")}
                                    className="font-semibold text-[#E50914] hover:underline"
                                >
                                    Registrate aquí
                                </button>
                            </div>
                        )}

                        {(mode === "login" && session) || mode === "forgot" ? (
                            <button
                                type="button"
                                onClick={() => switchMode("reset")}
                                className="w-full text-center text-sm font-medium text-slate-600 hover:text-slate-900 flex items-center justify-center gap-2 py-2"
                            >
                                <KeyRound className="h-4 w-4" />
                                Cambiar mi contraseña
                            </button>
                        ) : null}
                    </form>

                    <div className="text-center text-xs text-slate-400 mt-6">
                        Sistema interno de gestión operativa
                    </div>
                </div>
            </div>
        </div>
    )
}
