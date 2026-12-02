import { NyukiMark } from '@/Components/site/Mark';

export default function NyukiChatIdentity() {
    return (
        <div className="flex min-w-0 flex-1 items-center gap-3">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[0.9rem] bg-mustard text-olive-950">
                <NyukiMark className="h-7 w-7" />
            </span>
            <div className="min-w-0">
                <p className="font-display text-lg leading-tight text-olive-950">Nyuki AI</p>
                <p className="text-xs leading-tight text-olive-600">Nanyuki local guide</p>
            </div>
        </div>
    );
}
