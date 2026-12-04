{{ $headline }}

Hi {{ $greetingName }},

{{ $intro }}

Listing: {{ $listingTitle }}
@if ($adminNotesPlain)
Note from the team: {{ $adminNotesPlain }}
@endif

{{ $supportLine }}

{{ $actionLabel }}:
{{ $actionUrl }}

Contact {{ $appName }}:
Website: {{ $appUrl }}
Email: {{ $contactEmail }}
Phone: {{ $contactPhone }}

Disclaimer: {{ $disclaimer }} Contact us at {{ $contactEmail }}.

— {{ $appName }}
