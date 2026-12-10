const Svg = ({ children }) => (
  <svg className="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

export const IC = {
  grid: (
    <Svg>
      <rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" />
    </Svg>
  ),
  box: (
    <Svg>
      <path d="M21 8l-9-5-9 5 9 5 9-5z" /><path d="M3 8v8l9 5 9-5V8M12 13v8" />
    </Svg>
  ),
  archive: (
    <Svg>
      <rect x="3" y="3" width="18" height="5" rx="1" /><path d="M5 8v11a1 1 0 001 1h12a1 1 0 001-1V8M10 12h4" />
    </Svg>
  ),
  plus: (<Svg><path d="M12 5v14M5 12h14" /></Svg>),
  search: (<Svg><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" /></Svg>),
  alert: (
    <Svg>
      <path d="M12 9v4M12 17h.01" />
      <path d="M10.3 3.9L2 18a2 2 0 001.7 3h16.6a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z" />
    </Svg>
  ),
  layers: (
    <Svg>
      <path d="M12 2l10 5-10 5L2 7l10-5z" /><path d="M2 17l10 5 10-5M2 12l10 5 10-5" />
    </Svg>
  ),
  out: (<Svg><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" /></Svg>),
  undo: (<Svg><path d="M3 7v6h6" /><path d="M21 17a9 9 0 00-15-6.7L3 13" /></Svg>),
  clock: (<Svg><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></Svg>),
  peso: (<Svg><path d="M7 21V3h6a5 5 0 010 10H7M4 6.5h16M4 9.5h16" /></Svg>),
  user: (<Svg><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0116 0" /></Svg>),
  adjust: (<Svg><path d="M12 3v8M8 7h8M8 17h8" /></Svg>),
  users: (
    <Svg>
      <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8" />
    </Svg>
  ),
};