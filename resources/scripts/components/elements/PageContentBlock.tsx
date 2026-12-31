import React, { useEffect } from 'react';
import ContentContainer from '@/components/elements/ContentContainer';
import { CSSTransition } from 'react-transition-group';
import tw from 'twin.macro';
import FlashMessageRender from '@/components/FlashMessageRender';
import { useStoreState } from 'easy-peasy';
import { ApplicationStore } from '@/state';
import { useHyperPrefs } from '@/lib/thundercloud';

export interface PageContentBlockProps {
    title?: string;
    className?: string;
    showFlashKey?: string;
}

const PageContentBlock: React.FC<PageContentBlockProps> = ({ title, showFlashKey, className, children }) => {
    const [prefs] = useHyperPrefs();
    const name = useStoreState((state: ApplicationStore) => state.settings.data?.name);
    const displayName = !name || name.toLowerCase() === 'pterodactyl' ? 'ThunderCloud' : name;
    const copyrightLabel = (prefs.copyrightText || '').trim() || displayName;

    useEffect(() => {
        if (title) {
            document.title = `${displayName} I ${title}`;
        }
    }, [title, displayName]);

    return (
        <CSSTransition timeout={150} classNames={'fade'} appear in>
            <>
                <ContentContainer css={tw`my-5 sm:my-7`} className={className}>
                    {showFlashKey && <FlashMessageRender byKey={showFlashKey} css={tw`mb-4`} />}
                    {children}
                </ContentContainer>
                <div style={{ display: 'flex', justifyContent: 'center', padding: '12px 0 28px' }}>
                    <a
                        rel={'noopener nofollow noreferrer'}
                        href={'https://pterodactyl.io'}
                        target={'_blank'}
                        className={'hp-footer-pill'}
                    >
                        <span style={{ color: 'var(--hp-primary)', fontWeight: 600 }}>{copyrightLabel}&reg;</span>
                        <span style={{ color: 'var(--hp-text-primary)', fontWeight: 700 }}>{new Date().getFullYear()}</span>
                    </a>
                </div>
            </>
        </CSSTransition>
    );
};

export default PageContentBlock;
