export default function NyukiThinkingStatus() {
    return (
        <p className="inline-flex items-center gap-2.5 rounded-xl border border-olive-200/70 bg-white px-3 py-2 text-sm font-medium text-olive-700">
            <span className="h-3.5 w-3.5 rounded-full border-2 border-olive-200 border-t-olive-600 motion-safe:animate-spin" aria-hidden="true" />
            Nyuki is preparing a reply…
        </p>
    );
}
