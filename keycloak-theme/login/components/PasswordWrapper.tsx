import type { JSX } from "@keycloakify/login-ui/tools/JSX";
import { useIsPasswordRevealed } from "@keycloakify/login-ui/tools/useIsPasswordRevealed";
import { useKcClsx } from "@keycloakify/login-ui/useKcClsx";
import { useI18n } from "../i18n";

export function PasswordWrapper(props: {
    passwordInputId: string;
    toggleVisibilityButtonTabId?: number;
    children: JSX.Element;
}) {
    const { passwordInputId, toggleVisibilityButtonTabId, children } = props;

    const { msgStr } = useI18n();

    const { kcClsx } = useKcClsx();

    const { isPasswordRevealed, toggleIsPasswordRevealed } = useIsPasswordRevealed({
        passwordInputId
    });

    return (
        <div className={kcClsx("kcInputGroup")}>
            {children}
            <button
                type="button"
                className={kcClsx("kcFormPasswordVisibilityButtonClass")}
                aria-label={msgStr(isPasswordRevealed ? "hidePassword" : "showPassword")}
                aria-controls={passwordInputId}
                onClick={toggleIsPasswordRevealed}
                tabIndex={toggleVisibilityButtonTabId}
            >
                <i
                    className={kcClsx(
                        isPasswordRevealed
                            ? "kcFormPasswordVisibilityIconHide"
                            : "kcFormPasswordVisibilityIconShow"
                    )}
                    aria-hidden
                />
            </button>
        </div>
    );
}
