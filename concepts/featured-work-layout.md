# Featured Work Section Layout Concept

This document outlines the design and structural architecture for the "Featured Work" section on the landing page, based on the provided reference design.

## Core Requirements
1. **Project Limit**: Display only the latest two projects.
2. **"Discover All" Trigger**: If the total number of projects exceeds two, a "Discover All" button/link will be rendered below the featured projects to direct users to a full project archive.
3. **Action Buttons**: Each project card will feature two specific calls to action:
   - **Primary**: "Live Site" (External link to the production build).
   - **Secondary**: "Read Case Study" (Internal link to the full case study page, utilizing the seamless page transition architecture).

## Desktop Grid Layout (12-Column CSS Grid)
The layout heavily utilizes the established 12-column grid system (`.grid-12`) for a structured, editorial aesthetic.

### 1. Left Column (Media & Title)
- **Grid Span**: Columns 1 through 8 (`grid-column: 1 / 9`).
- **Title**: A large, expressive project title sits at the top left.
- **Image**: A prominent featured image sits directly below the title, maintaining a cinematic aspect ratio.

### 2. Right Column (Metadata & Details)
- **Grid Span**: Columns 9 through 12 (`grid-column: 9 / -1`).
- **Description**: A short paragraph summarizing the project's purpose and kinetic elegance.
- **Metadata Table**: A CSS grid or flexbox structured table listing project details (e.g., Role, Year, Tech Stack).
- **Actions**: Positioned at the bottom of the column.
  - *Primary Button*: "Live Site"
  - *Secondary Button*: "Read Case Study"
- **Index Number**: A large, stylized, low-opacity number (e.g., `/01`, `/02`) anchored to the bottom right of the column to denote project order.

## Responsive Adjustments
- **Tablet (max-width: 1024px)**: 
  - The 12-column grid may break down into an 8-column or stacked layout depending on legibility.
  - Image spans full width (`1 / -1`).
  - Text and metadata move below the image.
- **Mobile (max-width: 768px)**: 
  - Standard vertical stacking.
  - Order: Title -> Image -> Description -> Metadata -> Buttons.
