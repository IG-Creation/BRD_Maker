import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  HeadingLevel,
  Packer,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType
} from 'docx';
import { BrdDocument, SectionId } from '../types/brd';
import { formatHumanExample, formatImportanceLabel } from './humanizeBrd';

const PRIMARY_HEX = '312E81';
const SUBTLE_FILL = 'EEF2FF';
const HEADER_FILL = '1E293B';
const BORDER_HEX = 'CBD5E1';

function cellBorders() {
  return {
    top: { style: BorderStyle.SINGLE, size: 4, color: BORDER_HEX },
    bottom: { style: BorderStyle.SINGLE, size: 4, color: BORDER_HEX },
    left: { style: BorderStyle.SINGLE, size: 4, color: BORDER_HEX },
    right: { style: BorderStyle.SINGLE, size: 4, color: BORDER_HEX }
  };
}

function makeHeading(text: string): Paragraph {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 280, after: 120 },
    children: [
      new TextRun({
        text,
        bold: true,
        size: 26,
        color: PRIMARY_HEX
      })
    ]
  });
}

function makeLabeledParagraph(label: string, value: string): Paragraph {
  return new Paragraph({
    spacing: { after: 120 },
    children: [
      new TextRun({ text: `${label}: `, bold: true, size: 22, color: '0F172A' }),
      new TextRun({ text: value || 'N/A', size: 22, color: '334155' })
    ]
  });
}

function makeStyledTable(headers: string[], rows: string[][]): Table {
  const headerRow = new TableRow({
    tableHeader: true,
    children: headers.map(
      (h) =>
        new TableCell({
          shading: { type: ShadingType.CLEAR, fill: HEADER_FILL },
          borders: cellBorders(),
          children: [
            new Paragraph({
              spacing: { before: 60, after: 60 },
              children: [new TextRun({ text: h, bold: true, size: 20, color: 'FFFFFF' })]
            })
          ]
        })
    )
  });

  const bodyRows = rows.map(
    (row, idx) =>
      new TableRow({
        children: row.map(
          (val) =>
            new TableCell({
              shading:
                idx % 2 === 1 ? { type: ShadingType.CLEAR, fill: 'F8FAFC' } : undefined,
              borders: cellBorders(),
              children: [
                new Paragraph({
                  spacing: { before: 50, after: 50 },
                  children: [new TextRun({ text: val || '—', size: 20, color: '1E293B' })]
                })
              ]
            })
        )
      })
  );

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [headerRow, ...bodyRows]
  });
}

export function buildDocxDocument(doc: BrdDocument): Document {
  const enabled = (id: SectionId) => doc.enabledSections[id] !== false;
  const children: Array<Paragraph | Table> = [];

  // Title banner
  children.push(
    new Paragraph({
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: `${doc.metadata.docCode}  •  v${doc.metadata.version}  •  ${doc.metadata.status.toUpperCase()}`,
          bold: true,
          size: 18,
          color: '4F46E5'
        })
      ]
    }),
    new Paragraph({
      heading: HeadingLevel.TITLE,
      spacing: { after: 100 },
      children: [
        new TextRun({
          text: doc.metadata.title || 'Business Requirements Document',
          bold: true,
          size: 38,
          color: '0F172A'
        })
      ]
    }),
    new Paragraph({
      spacing: { after: 220 },
      shading: { type: ShadingType.CLEAR, fill: SUBTLE_FILL },
      children: [
        new TextRun({
          text: `Initiative: ${doc.metadata.projectName}  |  Owner: ${doc.metadata.owner}  |  Target: ${doc.metadata.targetLaunchDate || 'TBD'}`,
          size: 20,
          color: '1E293B'
        })
      ]
    })
  );

  const isMainOnly = doc.depth === 'main-only';
  const recommendedSet =
    doc.recommendedPreviewSections && doc.recommendedPreviewSections.length > 0
      ? new Set<SectionId>(doc.recommendedPreviewSections)
      : null;
  const skippedSections = new Set<SectionId>(['scenarios', 'suggestions', 'governance', 'screens']);

  for (const sectionId of doc.sectionOrder) {
    if (skippedSections.has(sectionId)) continue;
    if (!enabled(sectionId)) continue;
    if (isMainOnly && recommendedSet && !recommendedSet.has(sectionId)) continue;

    switch (sectionId) {
      case 'metadata':
        children.push(
          makeHeading('1. Document Control & Metadata'),
          makeStyledTable(
            ['Field', 'Value'],
            [
              ['Document ID', doc.metadata.docCode],
              ['Project / Initiative', doc.metadata.projectName],
              ['Version & Status', `v${doc.metadata.version} (${doc.metadata.status})`],
              ['Product Owner', doc.metadata.owner],
              ['Department', doc.metadata.department],
              ['Target Launch Date', doc.metadata.targetLaunchDate || 'TBD'],
              ['Last Updated', doc.metadata.lastUpdated],
              ['Tags', doc.metadata.tags.join(', ') || 'None']
            ]
          )
        );
        break;

      case 'executiveSummary':
        children.push(
          makeHeading('2. Executive Summary'),
          makeLabeledParagraph('Problem Statement', doc.executiveSummary.problemStatement),
          makeLabeledParagraph('Proposed Solution', doc.executiveSummary.proposedSolution),
          makeLabeledParagraph('Business Value', doc.executiveSummary.businessValue),
          makeLabeledParagraph('Urgency Driver', doc.executiveSummary.urgencyDriver)
        );
        break;

      case 'objectives':
        children.push(makeHeading('3. Business Objectives & KPIs'));
        if (doc.objectives.length > 0) {
          children.push(
            makeStyledTable(
              ['Objective', 'KPI / Metric', 'Baseline', 'Target', 'Timeframe'],
              doc.objectives.map((o) => [o.objective, o.kpiMetric, o.baseline, o.target, o.timeframe])
            )
          );
        } else {
          children.push(new Paragraph({ text: 'No objectives recorded yet.' }));
        }
        break;

      case 'stakeholders':
        children.push(makeHeading('4. Stakeholders & RACI Matrix'));
        if (doc.stakeholders.length > 0) {
          children.push(
            makeStyledTable(
              ['Name', 'Role', 'Department', 'RACI', 'Sign-Off'],
              doc.stakeholders.map((s) => [s.name, s.role, s.department, s.raci, s.signOffStatus])
            )
          );
        } else {
          children.push(new Paragraph({ text: 'No stakeholders recorded yet.' }));
        }
        break;

      case 'scope':
        children.push(
          makeHeading('5. Scope Boundaries (In-Scope vs. Out-of-Scope)'),
          makeStyledTable(
            ['Boundary', 'Item', 'Phase', 'Rationale'],
            [
              ...doc.inScope.map((i) => ['IN SCOPE', i.item, i.phase, i.rationale]),
              ...doc.outOfScope.map((i) => ['OUT OF SCOPE', i.item, i.phase, i.rationale])
            ]
          )
        );
        break;

      case 'personasFlows':
        children.push(makeHeading('6. User Personas & Core Flows'));
        if (doc.personasFlows.length > 0) {
          children.push(
            makeStyledTable(
              ['Persona', 'Role', 'Pain Points', 'Primary User Flow'],
              doc.personasFlows.map((p) => [p.personaName, p.roleDescription, p.painPoints, p.primaryFlow])
            )
          );
        } else {
          children.push(new Paragraph({ text: 'No personas documented.' }));
        }
        break;

      case 'functionalRequirements':
        children.push(makeHeading('Core Business Logics & Screen-by-Screen Specification'));
        if (doc.coreLogics && doc.coreLogics.length > 0) {
          for (const logic of doc.coreLogics) {
            children.push(
              new Paragraph({
                spacing: { after: 60 },
                children: [new TextRun({ text: `• ${logic}`, size: 20, color: '1E293B' })]
              })
            );
          }
        }
        if (doc.screenSpecs && doc.screenSpecs.length > 0) {
          if (doc.workflowEngineRule) {
            children.push(makeLabeledParagraph('Single Workflow Engine', doc.workflowEngineRule));
          }
          for (const sp of doc.screenSpecs) {
            children.push(makeHeading(`${sp.screenNumber}: ${sp.title}`));
            children.push(makeLabeledParagraph('Where to open', sp.navigationPath));
            children.push(makeLabeledParagraph('Purpose', sp.purpose));
            if (sp.existingNote) {
              children.push(makeLabeledParagraph('Existing Screen Note', sp.existingNote));
            }
            if (sp.staticSections && sp.staticSections.length > 0) {
              children.push(
                makeStyledTable(
                  ['Read-Only Reference Section', 'Details Shown'],
                  sp.staticSections.map((st) => [st.title, st.details])
                )
              );
            }
            if (sp.filtersTable && sp.filtersTable.length > 0) {
              children.push(
                makeStyledTable(
                  ['Filter', 'Type', 'Filter Logic & Behavior'],
                  sp.filtersTable.map((flt) => [flt.filter, flt.inputType, flt.defaultAndLogic])
                )
              );
            }
            if (sp.elementsTable.length > 0) {
              children.push(
                makeStyledTable(
                  ['Column / Element', 'Type', 'Display & Business Logic'],
                  sp.elementsTable.map((e) => [e.element, e.type, e.logic])
                )
              );
            }
            if (sp.popupAndActionRules && sp.popupAndActionRules.length > 0) {
              children.push(
                makeStyledTable(
                  ['Trigger / Button', 'Popup / Target Opened', 'System Reaction & Rules'],
                  sp.popupAndActionRules.map((pa) => [pa.trigger, pa.opensOrAction, pa.systemReaction])
                )
              );
            }
            if (sp.editabilityRules && sp.editabilityRules.length > 0) {
              children.push(
                makeStyledTable(
                  ['Editability / Rework Rule', 'How It Works'],
                  sp.editabilityRules.map((er) => [er.rule, er.detail])
                )
              );
            }
            if (sp.fieldGroups) {
              for (const fg of sp.fieldGroups) {
                children.push(
                  new Paragraph({
                    spacing: { before: 140, after: 60 },
                    children: [new TextRun({ text: fg.groupTitle, bold: true, size: 22 })]
                  }),
                  makeStyledTable(
                    ['Field (* Mandatory)', 'Input Type', 'Rules & Options'],
                    fg.fields.map((fld) => [`${fld.label}${fld.required ? ' *' : ''}`, fld.inputType, fld.rules])
                  )
                );
              }
            }
            if (sp.ifThenLogics && sp.ifThenLogics.length > 0) {
              children.push(
                makeStyledTable(
                  ['When / Condition', 'System Reaction & Behavior'],
                  sp.ifThenLogics.map((it) => [it.condition, it.reaction])
                )
              );
            }
          }
          if (doc.roleStatusMatrix && doc.roleStatusMatrix.length > 0) {
            children.push(
              makeHeading('Roles & Permitted Actions Matrix'),
              makeStyledTable(
                [
                  'Status',
                  doc.roleColumnLabels?.actor1 || 'Primary User Sees',
                  doc.roleColumnLabels?.actor2 || 'Operations / Branch Sees',
                  doc.roleColumnLabels?.actor3 || 'Approver Sees'
                ],
                doc.roleStatusMatrix.map((m) => [m.status, m.actor1View, m.actor2View, m.actor3View])
              )
            );
          }
          if (doc.syncAndAuditRules && doc.syncAndAuditRules.length > 0) {
            children.push(makeHeading('Cross-Screen Single-Source Sync Rules'));
            for (const rule of doc.syncAndAuditRules) {
              children.push(
                new Paragraph({
                  spacing: { after: 60 },
                  children: [new TextRun({ text: `• ${rule}`, size: 20, color: '334155' })]
                })
              );
            }
          }
        }
        if ((!doc.screenSpecs || doc.screenSpecs.length === 0 || doc.depth === 'full') && doc.functionalRequirements.length > 0) {
          children.push(
            makeStyledTable(
              ['#', 'What Happens & Business Logic', 'Real-Life Example', 'Importance'],
              doc.functionalRequirements.map((fr, idx) => [
                String(idx + 1),
                `${fr.title}\n${fr.description}`,
                formatHumanExample(fr),
                formatImportanceLabel(fr.priority)
              ])
            )
          );
        } else if ((!doc.screenSpecs || doc.screenSpecs.length === 0) && doc.functionalRequirements.length === 0) {
          children.push(new Paragraph({ text: 'No rules or logic added yet.' }));
        }
        break;

      case 'nonFunctionalRequirements':
        children.push(makeHeading('8. Speed, Safety & Reliability Standards'));
        if (doc.nonFunctionalRequirements.length > 0) {
          children.push(
            makeStyledTable(
              ['Focus Area', 'What We Promise', 'Target Measure', 'Importance'],
              doc.nonFunctionalRequirements.map((nfr) => [
                nfr.category,
                nfr.requirement,
                nfr.targetMetric,
                formatImportanceLabel(nfr.priority)
              ])
            )
          );
        } else {
          children.push(new Paragraph({ text: 'No service standards added yet.' }));
        }
        break;

      case 'assumptionsDependencies':
        children.push(makeHeading('9. Assumptions & Team Dependencies'));
        if (doc.assumptionsDependencies.length > 0) {
          children.push(
            makeStyledTable(
              ['Type', 'Details', 'Owner', 'Impact'],
              doc.assumptionsDependencies.map((d) => [d.kind, d.description, d.owner, d.impact])
            )
          );
        } else {
          children.push(new Paragraph({ text: 'None recorded.' }));
        }
        break;

      case 'scenarios':
        children.push(makeHeading('🔍 What-If Scenarios & Real Examples'));
        if (doc.scenarios.length > 0) {
          children.push(
            makeStyledTable(
              ['Scenario', 'When This Happens', 'What Happens Next', 'Why It Matters'],
              doc.scenarios.map((s) => [
                `${s.title} (${s.category})`,
                s.trigger,
                s.expectedBehavior,
                s.nonTechSummary
              ])
            )
          );
        } else {
          children.push(new Paragraph({ text: 'No scenarios recorded.' }));
        }
        break;

      case 'governance':
        children.push(makeHeading('🏛️ Team Rules & Approval Checks'));
        if (doc.governanceRules.length > 0) {
          children.push(
            makeStyledTable(
              ['Rule', 'How It Works', 'If Exception Occurs', 'Timer / Limit'],
              doc.governanceRules.map((g) => [
                g.ruleTitle,
                g.plainLanguageRule,
                g.exceptionHandling,
                g.slaOrThreshold
              ])
            )
          );
        } else {
          children.push(new Paragraph({ text: 'No team rules recorded.' }));
        }
        break;

      case 'screens':
        children.push(makeHeading('10. 🖥️ Interactive Screen Walkthroughs'));
        if (doc.screens.length > 0) {
          children.push(
            makeStyledTable(
              ['Code', 'Screen Name', 'Purpose', 'Walkthrough & Business Rules'],
              doc.screens.map((scr) => [
                scr.code,
                `${scr.emoji} ${scr.name}`,
                scr.purpose,
                `${scr.nonTechWalkthrough}\nRules: ${scr.businessRules.join(' | ')}`
              ])
            )
          );
        } else {
          children.push(new Paragraph({ text: 'No screens designed.' }));
        }
        break;

      case 'suggestions':
        children.push(makeHeading('11. 💡 Helpful Additions & Checks'));
        if (doc.suggestions.length > 0) {
          children.push(
            makeStyledTable(
              ['Status', 'Role', 'Suggestion', 'Why It Matters', 'Recommended Action'],
              doc.suggestions.map((s) => [
                s.applied ? 'Applied' : 'Suggested',
                s.role.toUpperCase(),
                s.title,
                s.reasonWhyMissed,
                s.payloadText
              ])
            )
          );
        } else {
          children.push(new Paragraph({ text: 'No missed-scenario suggestions.' }));
        }
        break;

      case 'attachments':
        children.push(makeHeading('12. 🖼️ Reference Images & Mockups'));
        if (doc.attachments.length > 0) {
          children.push(
            makeStyledTable(
              ['File Name', 'Dimensions', 'Compressed Size', 'Notes'],
              doc.attachments.map((a) => [
                a.name,
                a.width && a.height ? `${a.width}x${a.height}` : 'Image',
                `${a.compressedBytes} B (${a.savingsPct}% saved)`,
                a.notes
              ])
            )
          );
        } else {
          children.push(new Paragraph({ text: 'No visual mockups attached.' }));
        }
        break;

      case 'risks':
        children.push(makeHeading('10. Risks & Mitigation Plan'));
        if (doc.risks.length > 0) {
          children.push(
            makeStyledTable(
              ['Potential Risk', 'Likelihood', 'Impact', 'How We Handle It', 'Owner'],
              doc.risks.map((r) => [r.description, r.likelihood, r.impact, r.mitigation, r.owner])
            )
          );
        } else {
          children.push(new Paragraph({ text: 'No risks recorded.' }));
        }
        break;

      case 'timeline':
        children.push(makeHeading('11. Implementation Timeline & Milestones'));
        if (doc.timeline.length > 0) {
          children.push(
            makeStyledTable(
              ['Phase', 'Deliverable', 'Target Date', 'Owner', 'Status'],
              doc.timeline.map((m) => [m.phase, m.deliverable, m.targetDate, m.owner, m.status])
            )
          );
        } else {
          children.push(new Paragraph({ text: 'No timeline milestones recorded.' }));
        }
        break;

      case 'approvals':
        children.push(makeHeading('12. Sign-Off & Revision History'));
        if (doc.approvals.length > 0) {
          children.push(
            makeStyledTable(
              ['Approver', 'Role', 'Status', 'Date', 'Comments'],
              doc.approvals.map((a) => [a.approver, a.role, a.status, a.date, a.comments])
            )
          );
        }
        if (doc.revisions.length > 0) {
          children.push(
            new Paragraph({ spacing: { before: 140 }, children: [new TextRun({ text: 'Revision History', bold: true, size: 22 })] }),
            makeStyledTable(
              ['Version', 'Date', 'Author', 'Summary'],
              doc.revisions.map((r) => [r.version, r.date, r.author, r.summary])
            )
          );
        }
        break;
    }
  }

  return new Document({
    creator: doc.metadata.owner || 'Product Management',
    title: doc.metadata.title,
    description: doc.executiveSummary.proposedSolution,
    sections: [
      {
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: `${doc.metadata.docCode} | ${doc.metadata.title} (v${doc.metadata.version})`,
                    size: 16,
                    color: '64748B'
                  })
                ]
              })
            ]
          })
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({ text: 'Business Requirements Document • Confidential • Page ', size: 16, color: '64748B' }),
                  new TextRun({ children: [PageNumber.CURRENT], size: 16, color: '64748B' })
                ]
              })
            ]
          })
        },
        children
      }
    ]
  });
}

export async function exportBrdToDocxBlob(doc: BrdDocument): Promise<Blob> {
  const docxDoc = buildDocxDocument(doc);
  return Packer.toBlob(docxDoc);
}

export async function exportBrdToDocxBytes(doc: BrdDocument): Promise<Uint8Array> {
  const docxDoc = buildDocxDocument(doc);
  const buf = await Packer.toBuffer(docxDoc);
  return new Uint8Array(buf);
}
