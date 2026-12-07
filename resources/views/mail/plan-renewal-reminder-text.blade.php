{{ $headline }}

Hi {{ $greetingName }},

{{ $intro }}

Plan: {{ $planLabel }}@if ($periodLabel) ({{ $periodLabel }})@endif
Days left: {{ $daysLeft }}@if ($expiresAtLabel) (expires {{ $expiresAtLabel }})@endif

If the plan is not renewed, your account moves to Free. Your listings stay on the website on the Free plan, without paid placement or features. Renew to restore them.

{{ $actionLabel }}:
{{ $actionUrl }}

Contact {{ $appName }}:
Website: {{ $appUrl }}
Email: {{ $contactEmail }}
Phone: {{ $contactPhone }}

Disclaimer: {{ $disclaimer }} Contact us at {{ $contactEmail }}.

— {{ $appName }}
