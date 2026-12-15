import { Input } from '@/components/ui/input';

type SettingsInputProps = Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    'className'
>;

export function SettingsInput(props: SettingsInputProps) {
    return <Input {...props} className="h-10 bg-background" />;
}
