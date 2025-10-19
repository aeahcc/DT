# Flight Timeline Builder

A sophisticated flight operations timeline application with reference times (SCH departure, Actual Departure, Tow Start/End), flexible time controls, and multi-point time calculations. Purpose-built for flight operations with overnight handling support and comprehensive operational guidelines.

## Progressive Web App (PWA)

This application is a fully installable PWA that works on both mobile and desktop devices:

- **Install on Mobile**: Tap "Add to Home Screen" from your browser menu (iOS Safari, Android Chrome)
- **Install on Desktop**: Click the install icon in your browser's address bar (Chrome, Edge)
- **Offline Support**: Works offline after first visit with service worker caching
- **App-like Experience**: Full-screen mode, custom app icon, no browser UI
- **Fast Loading**: Cached assets load instantly

## Features

### Reference Times
- **SCH Departure** - Scheduled departure time (Ref 1)
- **Actual Departure** - Actual departure time (Ref 2)
- **Tow Start** - Pushback/tow start time (Ref 3 - Optional)
- **Tow End** - Pushback/tow completion time (Ref 4 - Optional)
- **Flexible time input** - +5m/-5m increment buttons for quick adjustments
- **Preset dropdowns** - Common time presets for rapid entry
- **Day span handling** - Support for overnight and multi-day operations
- **Timezone labeling** - Track timezone information

### Event Management
- **Dynamic event creation** - Add unlimited custom events
- **Event title presets** - Quick-select common flight operations (MCD Open/Closed, Cargo, JB PULLED, Airstart, Cleaning, Catering)
- **Event linking** - Link paired events (e.g., "Catering On" → "Catering Off") to automatically calculate duration between them
- **Drag-to-reorder** - Reorganize events by dragging
- **Quick time buttons** - One-click time selection
- **Day offset selectors** - Handle events spanning multiple days
- **Notes field** - Add context to each event

### Advanced Calculations
- **Time since previous event** - Automatic duration calculations
- **Multi-reference comparisons** - Calculate time differences from up to 3 reference points
- **Overnight handling** - Properly handles time calculations across midnight
- **Real-time updates** - Calculations update as you type

### Flight Information
- **Flight Number** - Track flight identifier
- **Terminal Selection** - Choose from terminals A, B, C, D, F, PAD, or HGR
- **Gate Input** - Record gate number
- **Overview Notes** - Add contextual information

### Data Management
- **LocalStorage persistence** - Save and load your timeline state
- **CSV export** - Download timeline data with full flight information headers
- **PDF export** - Generate professional PDF reports with jsPDF
- **Markdown export** - Copy formatted timeline to clipboard
- **Print support** - Print directly from browser

### Professional Interface
- **Dark theme** - Easy on the eyes for extended use
- **Operational Guidelines** - Toggleable reference section with flight operations timing requirements and critical notes
- **Compact/Detailed view** - Toggle between simplified and full data views for the timeline table
- **Custom event colors** - Color-code events with quick presets (blue, green, orange, red, purple) or custom colors
- **Visual timeline** - Interactive timeline showing events across 24-hour period
- **Responsive design** - Works on all screen sizes
- **Accessible** - Keyboard navigation and screen reader friendly
- **Status updates** - Clear feedback on actions

## Usage

### Setting Up Reference Times

1. **Base Date** (optional): Set a calendar date for reference
2. **Timezone Label**: Enter timezone (e.g., "CDT", "UTC", "EST")
3. **Span Days**: Select how many days the timeline spans
4. **Reference Times**: Set up to 4 anchor times:
   - Enter time manually or use +5m/-5m buttons
   - Select from preset dropdown for common times
   - Leave blank if not needed

### Adding Events

1. Click "Add event" button
2. Enter event title manually or select from preset dropdown:
   - MCD Open / MCD Closed
   - Cargo Open / Cargo Closed
   - JB PULLED
   - Airstart Start / Airstart End
   - Cleaning On / Cleaning Off
   - Catering On / Catering Off
3. Set time using:
   - Manual entry in time picker
   - +5m/-5m adjustment buttons
   - Preset dropdown
   - Quick time buttons (00:00, 06:00, 12:00, etc.)
4. Select day offset if event spans multiple days
5. Add optional notes
6. (Optional) Assign a custom color to the event using the color picker or quick presets
7. (Optional) Link the event to another event to calculate duration between them

### Linking Events

Link paired events to automatically calculate the duration between them:

1. Create two related events (e.g., "Catering On" and "Catering Off")
2. Set the time for both events
3. In the second event, use the **"Link to"** dropdown to select the first event
4. The **Duration column** in the timeline table will show the time difference with a 🔗 icon
5. Hover over the duration to see which event it's linked to
6. This is perfect for tracking:
   - Catering On → Catering Off
   - Cleaning On → Cleaning Off
   - MCD Open → MCD Closed
   - Cargo Open → Cargo Closed
   - Any activity with start/end times

### Using Operational Guidelines

The Operational Guidelines section provides quick reference for flight operations timing:

- **Toggle visibility** - Click the "Hide" or "Show" button to collapse/expand the guidelines
- **Arrival timing** - See standard timing for arrival operations (A-20 through A+10)
- **Departure timing** - Reference departure milestones (D-90 through D-0)
- **Critical requirements**:
  - **Cargo Door**: Must be closed at D-4 MIN before departure (late if not closed)
  - **Airstart Operations**: All departments must be ready at D-7 MIN to allow time for airstart

### Reordering Events

- Click and drag the ⋮⋮ handle to reorder events
- Events can be arranged in any sequence
- Calculations update automatically

### Viewing Calculations

The calculated timeline table shows:
- **Event index** - Sequential numbering
- **Time** - Formatted time with timezone and day offset
- **Event details** - Title and notes
- **Duration** - Time between linked events (shows 🔗 icon when linked)
- **Since previous** - Time elapsed from previous event
- **Since ref 1/2/3** - Time differences from reference points

**Toggle View Modes**:
- **Compact View**: Hides optional columns for a cleaner display
- **Detailed View**: Shows all calculation columns

### Saving and Loading

- **Save**: Stores complete timeline state in browser
- **Load**: Restores previously saved state
- **Reset all**: Clears everything (with confirmation)

### Exporting Data

- **Export CSV**: Download spreadsheet-compatible file
- **Copy Markdown**: Copy formatted table for documentation
- **Print/PDF**: Use browser print function

## Use Cases

### Flight Operations
Track:
- Scheduled vs. actual times
- Gate arrival and departure
- Tow operations
- Delay calculations

### Project Management
Monitor:
- Milestone timing
- Task durations
- Schedule variance
- Critical path events

### Event Coordination
Record:
- Event sequences
- Setup and breakdown times
- Participant arrivals
- Duration tracking

### Operations Analysis
Analyze:
- Process efficiency
- Bottleneck identification
- Time variance patterns
- Performance metrics

## Technical Details

- **Pure JavaScript** - No frameworks or dependencies
- **LocalStorage** - Client-side data persistence
- **Responsive CSS Grid** - Adapts to all screen sizes
- **Print-friendly** - Optimized print stylesheet
- **GitHub Pages ready** - Static hosting compatible

## Browser Support

Works in all modern browsers:
- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Opera 76+

## Deployment

### Local Use
1. Open `index.html` in a browser
2. No server required

### GitHub Pages
1. Push to GitHub repository
2. Enable Pages in repository settings
3. Select main branch as source
4. Access at `https://username.github.io/repo-name`

### Other Static Hosts
Compatible with:
- Netlify
- Vercel
- Cloudflare Pages
- Any static file hosting

## Privacy

- All data stored locally in your browser
- No external servers or API calls
- Data never leaves your device
- Safe for confidential information

## Tips

- Use reference times for important milestones
- Add events in any order, then drag to sequence
- Notes field useful for context or explanations
- Save frequently if working on complex timelines
- Export before clearing for backup

## License

Free to use and modify for any purpose.
