import { useEffect, useState } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import type { EmailOtpType } from "@supabase/supabase-js"
import { supabase } from "@/lib/supabase"
import { Loader2, AlertCircle, CheckCircle2 } from "lucide-react"

const VALID_TYPES: EmailOtpType[] = [
    "signup",
    "invite",
    "magiclink",
    "recovery",
    "email_change",
    "email",
]

export default function AuthConfirmPage() {
    const [searchParams] = useSearchParams()
    const navigate = useNavigate()
    const tokenHash = searchParams.get("token_hash")
    const rawType = searchParams.get("type") as EmailOtpType | null
    const isValidParams = Boolean(tokenHash && rawType && VALID_TYPES.includes(rawType))

    const [status, setStatus] = useState<"verifying" | "success" | "error">(
        isValidParams ? "verifying" : "error"
    )
    const [errorMessage, setErrorMessage] = useState(
        isValidParams ? "" : "El enlace de verificación es inválido o está incompleto."
    )

    useEffect(() => {
        if (!isValidParams || !tokenHash || !rawType) return

        let cancelled = false

        const verify = async () => {
            const { error } = await supabase.auth.verifyOtp({
                token_hash: tokenHash,
                type: rawType,
            })

            if (cancelled) return

            if (error) {
                setStatus("error")
                setErrorMessage("El enlace expiró o ya fue utilizado. Solicitá uno nuevo desde el inicio de sesión.")
                return
            }

            setStatus("success")

            if (rawType === "recovery") {
                navigate("/login?mode=reset", { replace: true })
            } else {
                // Para confirmaciones de registro, cerramos sesión si está pendiente de alta admin
                await supabase.auth.signOut()
                navigate("/login?confirmed=1", { replace: true })
            }
        }

        verify()

        return () => {
            cancelled = true
        }
    }, [isValidParams, navigate, rawType, tokenHash])

    return (
        <div className="flex min-h-screen items-center justify-center bg-slate-950 p-6 text-white">
            <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center space-y-4 shadow-2xl">
                {status === "verifying" && (
                    <>
                        <Loader2 className="mx-auto h-10 w-10 animate-spin text-primary" />
                        <h1 className="text-xl font-bold">Verificando enlace...</h1>
                        <p className="text-sm text-slate-400">
                            Aguardá un momento mientras validamos tu solicitud.
                        </p>
                    </>
                )}

                {status === "success" && (
                    <>
                        <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
                        <h1 className="text-xl font-bold">¡Verificación exitosa!</h1>
                        <p className="text-sm text-slate-400">Redirigiendo...</p>
                    </>
                )}

                {status === "error" && (
                    <>
                        <AlertCircle className="mx-auto h-10 w-10 text-red-400" />
                        <h1 className="text-xl font-bold">No se pudo verificar el enlace</h1>
                        <p className="text-sm text-slate-400">{errorMessage}</p>
                        <button
                            type="button"
                            onClick={() => navigate("/login", { replace: true })}
                            className="mt-2 w-full rounded-lg bg-[#E50914] hover:bg-[#b8070f] px-4 py-2.5 text-sm font-semibold text-white transition-colors"
                        >
                            Ir al inicio de sesión
                        </button>
                    </>
                )}
            </div>
        </div>
    )
}
