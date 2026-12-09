import type { ImgHTMLAttributes } from 'react';
import { appUrl } from '../../app-url';

type BrandLogoProps = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'alt'>;

/** One vector master for the sidebar, login screen and application icons. */
export function BrandLogo(props: BrandLogoProps) {
    return (
        <img
            width={64}
            height={64}
            {...props}
            src={appUrl('/core/icons/logo.svg')}
            alt=""
            aria-hidden="true"
        />
    );
}
