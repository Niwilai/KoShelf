import { LuLock } from 'react-icons/lu';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { translation } from '../../../shared/i18n';

type LoginPasswordFieldProps = {
    password: string;
    disabled: boolean;
    onPasswordChange: (value: string) => void;
};

export function LoginPasswordField({
    password,
    disabled,
    onPasswordChange,
}: LoginPasswordFieldProps) {
    return (
        <div className="space-y-2">
            <Label htmlFor="login-password">
                {translation.get('login.password')}
            </Label>
            <div className="relative">
                <LuLock
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                />
                <Input
                    id="login-password"
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => onPasswordChange(event.target.value)}
                    className="h-10 bg-background pl-10"
                    disabled={disabled}
                    required
                />
            </div>
        </div>
    );
}
