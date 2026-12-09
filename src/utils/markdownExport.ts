import { BrdDocument, SectionId } from '../types/brd';
import { buildDepartmentQuickChecks } from './departmentGuide';

function escapePipe(text: string): string {
  return (text || '').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').trim();
}

export function exportBrdToMarkdown(doc: BrdDocument): string {
  const lines: string[] = [];
  const enabled = (id: SectionId) => doc.enabledSections[id] !== false;

  lines.push(`# ${doc.metadata.title || 'Business Requirements Document'}`);
  lines.push('');

  const deptChecks = buildDepartmentQuickChecks(doc);
  if (deptChecks.length > 0) {
    lines.push('## 🤝 Department Quick-Check (Before Sign-Off)');
    lines.push('');
    for (const chk of deptChecks) {
      lines.push(`- **${chk.emoji} ${chk.department}** (*${chk.focusArea}*): ${chk.whatToCheck}`);
    }
    lines.push('');
  }

  for (const sectionId of doc.sectionOrder) {
    if (!enabled(sectionId)) continue;

    switch (sectionId) {
      case 'metadata':
        lines.push('## 1. Document Control & Metadata');
        lines.push('');
        lines.push('| Field | Value |');
        lines.push('| --- | --- |');
        lines.push(`| Document ID | ${escapePipe(doc.metadata.docCode)} |`);
        lines.push(`| Project / Initiative | ${escapePipe(doc.metadata.projectName)} |`);
        lines.push(`| Version | ${escapePipe(doc.metadata.version)} |`);
        lines.push(`| Status | ${escapePipe(doc.metadata.status)} |`);
        lines.push(`| Product Owner | ${escapePipe(doc.metadata.owner)} |`);
        lines.push(`| Department | ${escapePipe(doc.metadata.department)} |`);
        lines.push(`| Target Launch Date | ${escapePipe(doc.metadata.targetLaunchDate || 'TBD')} |`);
        lines.push(`| Last Updated | ${escapePipe(doc.metadata.lastUpdated)} |`);
        if (doc.metadata.tags.length > 0) {
          lines.push(`| Tags | ${escapePipe(doc.metadata.tags.join(', '))} |`);
        }
        lines.push('');
        break;

      case 'executiveSummary':
        lines.push('## 2. Executive Summary');
        lines.push('');
        if (doc.executiveSummary.problemStatement) {
          lines.push(`**Problem Statement:** ${doc.executiveSummary.problemStatement}`);
          lines.push('');
        }
        if (doc.executiveSummary.proposedSolution) {
          lines.push(`**Proposed Solution:** ${doc.executiveSummary.proposedSolution}`);
          lines.push('');
        }
        if (doc.executiveSummary.businessValue) {
          lines.push(`**Business Value:** ${doc.executiveSummary.businessValue}`);
          lines.push('');
        }
        if (doc.executiveSummary.urgencyDriver) {
          lines.push(`**Urgency Driver:** ${doc.executiveSummary.urgencyDriver}`);
          lines.push('');
        }
        break;

      case 'objectives':
        lines.push('## 3. Business Objectives & KPIs');
        lines.push('');
        if (doc.objectives.length === 0) {
          lines.push('_No objectives added yet._');
        } else {
          lines.push('| Objective | KPI / Metric | Baseline | Target | Timeframe |');
          lines.push('| --- | --- | --- | --- | --- |');
          for (const obj of doc.objectives) {
            lines.push(
              `| ${escapePipe(obj.objective)} | ${escapePipe(obj.kpiMetric)} | ${escapePipe(obj.baseline)} | ${escapePipe(obj.target)} | ${escapePipe(obj.timeframe)} |`
            );
          }
        }
        lines.push('');
        break;

      case 'stakeholders':
        lines.push('## 4. Stakeholders & RACI Matrix');
        lines.push('');
        if (doc.stakeholders.length === 0) {
          lines.push('_No stakeholders added yet._');
        } else {
          lines.push('| Name | Role | Department | RACI | Sign-Off |');
          lines.push('| --- | --- | --- | --- | --- |');
          for (const s of doc.stakeholders) {
            lines.push(
              `| ${escapePipe(s.name)} | ${escapePipe(s.role)} | ${escapePipe(s.department)} | ${escapePipe(s.raci)} | ${escapePipe(s.signOffStatus)} |`
            );
          }
        }
        lines.push('');
        break;

      case 'scope':
        lines.push('## 5. Scope Boundaries');
        lines.push('');
        lines.push('### In-Scope');
        if (doc.inScope.length === 0) {
          lines.push('- _None specified._');
        } else {
          for (const item of doc.inScope) {
            lines.push(
              `- **${item.item}**${item.phase ? ` (${item.phase})` : ''}${item.rationale ? ` — ${item.rationale}` : ''}`
            );
          }
        }
        lines.push('');
        lines.push('### Out-of-Scope');
        if (doc.outOfScope.length === 0) {
          lines.push('- _None specified._');
        } else {
          for (const item of doc.outOfScope) {
            lines.push(
              `- **${item.item}**${item.phase ? ` (${item.phase})` : ''}${item.rationale ? ` — ${item.rationale}` : ''}`
            );
          }
        }
        lines.push('');
        break;

      case 'personasFlows':
        lines.push('## 6. User Personas & Core Flows');
        lines.push('');
        if (doc.personasFlows.length === 0) {
          lines.push('_No personas defined yet._');
        } else {
          for (const p of doc.personasFlows) {
            lines.push(`### ${p.personaName || 'User Persona'}`);
            if (p.roleDescription) lines.push(`- **Role:** ${p.roleDescription}`);
            if (p.painPoints) lines.push(`- **Pain Points:** ${p.painPoints}`);
            if (p.primaryFlow) lines.push(`- **Primary Flow:** ${p.primaryFlow}`);
            lines.push('');
          }
        }
        lines.push('');
        break;

      case 'functionalRequirements':
        lines.push('## 7. Functional Requirements');
        lines.push('');
        if (doc.functionalRequirements.length === 0) {
          lines.push('_No functional requirements added yet._');
        } else {
          lines.push('| ID | Module | Title | Description | Priority | Acceptance Criteria | Status |');
          lines.push('| --- | --- | --- | --- | --- | --- | --- |');
          for (const fr of doc.functionalRequirements) {
            lines.push(
              `| ${escapePipe(fr.code)} | ${escapePipe(fr.module)} | ${escapePipe(fr.title)} | ${escapePipe(fr.description)} | ${escapePipe(fr.priority)} | ${escapePipe(fr.acceptanceCriteria)} | ${escapePipe(fr.status)} |`
            );
          }
        }
        lines.push('');
        if (doc.screenSpecs && doc.screenSpecs.length > 0) {
          lines.push('## Screen-by-Screen Specifications');
          lines.push('');
          if (doc.workflowEngineRule) {
            lines.push(`> ${doc.workflowEngineRule}`);
            lines.push('');
          }
          for (const sp of doc.screenSpecs) {
            lines.push(`### ${sp.screenNumber}: ${sp.title}`);
            lines.push(`- **Where:** ${sp.navigationPath}`);
            lines.push(`- **Purpose:** ${sp.purpose}`);
            if (sp.elementsTable.length > 0) {
              lines.push('| Element / Column | Type | Simple Business Logic |');
              lines.push('| --- | --- | --- |');
              for (const el of sp.elementsTable) {
                lines.push(`| ${escapePipe(el.element)} | ${escapePipe(el.type)} | ${escapePipe(el.logic)} |`);
              }
            }
            lines.push('');
          }
        }
        if (doc.roleStatusMatrix && doc.roleStatusMatrix.length > 0) {
          lines.push('## Roles & Permitted Actions Matrix');
          lines.push('');
          lines.push(
            `| Status | ${escapePipe(doc.roleColumnLabels?.actor1 || 'Primary User')} | ${escapePipe(doc.roleColumnLabels?.actor2 || 'Branch / Ops')} | ${escapePipe(doc.roleColumnLabels?.actor3 || 'Approver')} |`
          );
          lines.push('| --- | --- | --- | --- |');
          for (const row of doc.roleStatusMatrix) {
            lines.push(
              `| ${escapePipe(row.status)} | ${escapePipe(row.actor1View)} | ${escapePipe(row.actor2View)} | ${escapePipe(row.actor3View)} |`
            );
          }
          lines.push('');
        }
        break;

      case 'nonFunctionalRequirements':
        lines.push('## 8. Non-Functional Requirements');
        lines.push('');
        if (doc.nonFunctionalRequirements.length === 0) {
          lines.push('_No non-functional requirements added yet._');
        } else {
          lines.push('| ID | Category | Requirement | Target Metric / SLA | Priority |');
          lines.push('| --- | --- | --- | --- | --- |');
          for (const nfr of doc.nonFunctionalRequirements) {
            lines.push(
              `| ${escapePipe(nfr.code)} | ${escapePipe(nfr.category)} | ${escapePipe(nfr.requirement)} | ${escapePipe(nfr.targetMetric)} | ${escapePipe(nfr.priority)} |`
            );
          }
        }
        lines.push('');
        break;

      case 'assumptionsDependencies':
        lines.push('## 9. Assumptions, Constraints & Dependencies');
        lines.push('');
        if (doc.assumptionsDependencies.length === 0) {
          lines.push('_None listed._');
        } else {
          lines.push('| Type | Description | Owner | Impact |');
          lines.push('| --- | --- | --- | --- |');
          for (const item of doc.assumptionsDependencies) {
            lines.push(
              `| ${escapePipe(item.kind)} | ${escapePipe(item.description)} | ${escapePipe(item.owner)} | ${escapePipe(item.impact)} |`
            );
          }
        }
        lines.push('');
        break;

      case 'scenarios':
        lines.push('## 🔍 Scenarios & Edge Cases (Plain Language)');
        lines.push('');
        if (doc.scenarios.length === 0) {
          lines.push('_No scenarios added yet._');
        } else {
          lines.push('| ID | Category | Scenario | Trigger | Expected System Behavior | Simple Summary |');
          lines.push('| --- | --- | --- | --- | --- | --- |');
          for (const sc of doc.scenarios) {
            lines.push(
              `| ${escapePipe(sc.code)} | ${escapePipe(sc.category)} | ${escapePipe(sc.title)} | ${escapePipe(sc.trigger)} | ${escapePipe(sc.expectedBehavior)} | ${escapePipe(sc.nonTechSummary)} |`
            );
          }
        }
        lines.push('');
        break;

      case 'governance':
        lines.push('## 🏛️ Ops, Policy, Credit & Compliance Rules');
        lines.push('');
        if (doc.governanceRules.length === 0) {
          lines.push('_No governance rules specified._');
        } else {
          lines.push('| Role | Rule | Plain-Language Policy | Exception Handling | SLA / Threshold |');
          lines.push('| --- | --- | --- | --- | --- |');
          for (const g of doc.governanceRules) {
            lines.push(
              `| ${escapePipe(g.role.toUpperCase())} | ${escapePipe(g.ruleTitle)} | ${escapePipe(g.plainLanguageRule)} | ${escapePipe(g.exceptionHandling)} | ${escapePipe(g.slaOrThreshold)} |`
            );
          }
        }
        lines.push('');
        break;

      case 'screens':
        lines.push('## 🖥️ Interactive Screen Walkthroughs');
        lines.push('');
        if (doc.screens.length === 0) {
          lines.push('_No UI screens designed yet._');
        } else {
          for (const scr of doc.screens) {
            lines.push(`### ${scr.code}: ${scr.emoji} ${scr.name}`);
            lines.push(`- **Purpose:** ${scr.purpose}`);
            lines.push(`- **How It Works:** ${scr.nonTechWalkthrough}`);
            if (scr.businessRules.length > 0) {
              lines.push(`- **Rules:** ${scr.businessRules.join(' • ')}`);
            }
            lines.push('');
          }
        }
        lines.push('');
        break;

      case 'suggestions':
        lines.push('## 💡 Helpful Additions & Edge-Case Checks');
        lines.push('');
        if (doc.suggestions.length === 0) {
          lines.push('_No pending suggestions._');
        } else {
          for (const sug of doc.suggestions) {
            lines.push(
              `- [${sug.applied ? 'x' : ' '}] **${sug.title}** (${sug.impact} Impact) — ${sug.reasonWhyMissed}`
            );
          }
        }
        lines.push('');
        break;

      case 'attachments':
        lines.push('## 🖼️ Reference Images & Mockups');
        lines.push('');
        if (doc.attachments.length === 0) {
          lines.push('_No visual attachments uploaded._');
        } else {
          for (const att of doc.attachments) {
            lines.push(
              `- **${att.name}** (${att.compressedBytes} bytes, ${att.savingsPct}% compressed) — ${att.notes}`
            );
          }
        }
        lines.push('');
        break;

      case 'risks':
        lines.push('## 10. Risks & Mitigation Plan');
        lines.push('');
        if (doc.risks.length === 0) {
          lines.push('_No risks logged._');
        } else {
          lines.push('| ID | Risk | Likelihood | Impact | Mitigation Strategy | Owner |');
          lines.push('| --- | --- | --- | --- | --- | --- |');
          for (const r of doc.risks) {
            lines.push(
              `| ${escapePipe(r.code)} | ${escapePipe(r.description)} | ${escapePipe(r.likelihood)} | ${escapePipe(r.impact)} | ${escapePipe(r.mitigation)} | ${escapePipe(r.owner)} |`
            );
          }
        }
        lines.push('');
        break;

      case 'timeline':
        lines.push('## 11. Implementation Timeline & Milestones');
        lines.push('');
        if (doc.timeline.length === 0) {
          lines.push('_No milestones defined._');
        } else {
          lines.push('| Phase | Deliverable | Target Date | Owner | Status |');
          lines.push('| --- | --- | --- | --- | --- |');
          for (const ms of doc.timeline) {
            lines.push(
              `| ${escapePipe(ms.phase)} | ${escapePipe(ms.deliverable)} | ${escapePipe(ms.targetDate)} | ${escapePipe(ms.owner)} | ${escapePipe(ms.status)} |`
            );
          }
        }
        lines.push('');
        break;

      case 'approvals':
        lines.push('## 12. Sign-Off & Revision History');
        lines.push('');
        if (doc.approvals.length > 0) {
          lines.push('### Approvals');
          lines.push('| Approver | Role | Status | Date | Comments |');
          lines.push('| --- | --- | --- | --- | --- |');
          for (const app of doc.approvals) {
            lines.push(
              `| ${escapePipe(app.approver)} | ${escapePipe(app.role)} | ${escapePipe(app.status)} | ${escapePipe(app.date)} | ${escapePipe(app.comments)} |`
            );
          }
          lines.push('');
        }
        if (doc.revisions.length > 0) {
          lines.push('### Revision History');
          lines.push('| Version | Date | Author | Summary |');
          lines.push('| --- | --- | --- | --- |');
          for (const rev of doc.revisions) {
            lines.push(
              `| ${escapePipe(rev.version)} | ${escapePipe(rev.date)} | ${escapePipe(rev.author)} | ${escapePipe(rev.summary)} |`
            );
          }
          lines.push('');
        }
        break;
    }
  }

  return lines.join('\n').trim() + '\n';
}

export function exportBrdToSlackSummary(doc: BrdDocument): string {
  const mustCount = doc.functionalRequirements.filter((f) => f.priority === 'Must Have').length;
  const topFrs = doc.functionalRequirements
    .slice(0, 5)
    .map((f) => `• *${f.code}* [${f.priority}] ${f.title}`)
    .join('\n');
  const topKpis = doc.objectives
    .slice(0, 3)
    .map((o) => `• ${o.objective} -> Target: *${o.target}*`)
    .join('\n');

  return [
    `*BRD Brief: ${doc.metadata.title}* (${doc.metadata.docCode} | v${doc.metadata.version} | ${doc.metadata.status})`,
    `Owner: ${doc.metadata.owner} | Target Launch: ${doc.metadata.targetLaunchDate || 'TBD'}`,
    '',
    `*Problem:* ${doc.executiveSummary.problemStatement || 'TBD'}`,
    `*Solution:* ${doc.executiveSummary.proposedSolution || 'TBD'}`,
    doc.executiveSummary.businessValue ? `*Business Value:* ${doc.executiveSummary.businessValue}` : '',
    '',
    `*Key KPIs:*\n${topKpis || '• TBD'}`,
    '',
    `*Top Requirements (${mustCount} Must-Have / ${doc.functionalRequirements.length} Total):*\n${topFrs || '• TBD'}`,
    '',
    `*Out of Scope:* ${doc.outOfScope.map((o) => o.item).join('; ') || 'None specified'}`
  ]
    .filter((line) => line !== undefined)
    .join('\n');
}

export function exportBrdToJiraWiki(doc: BrdDocument): string {
  const lines: string[] = [];
  lines.push(`h1. ${doc.metadata.title} (${doc.metadata.docCode} v${doc.metadata.version})`);
  lines.push(
    `*Status:* ${doc.metadata.status} | *Owner:* ${doc.metadata.owner} | *Target Launch:* ${doc.metadata.targetLaunchDate || 'TBD'}`
  );
  lines.push('');
  lines.push('h2. Executive Summary');
  if (doc.executiveSummary.problemStatement) {
    lines.push(`*Problem:* ${doc.executiveSummary.problemStatement}`);
  }
  if (doc.executiveSummary.proposedSolution) {
    lines.push(`*Proposed Solution:* ${doc.executiveSummary.proposedSolution}`);
  }
  if (doc.executiveSummary.businessValue) {
    lines.push(`*Business Value:* ${doc.executiveSummary.businessValue}`);
  }
  lines.push('');
  lines.push('h2. Functional Requirements');
  lines.push('||ID||Module||Title||Priority||Acceptance Criteria||Status||');
  for (const fr of doc.functionalRequirements) {
    lines.push(
      `|${fr.code}|${escapePipe(fr.module)}|${escapePipe(fr.title)}|${fr.priority}|${escapePipe(fr.acceptanceCriteria)}|${fr.status}|`
    );
  }
  lines.push('');
  lines.push('h2. Scope Boundaries');
  lines.push('*In-Scope:*');
  for (const s of doc.inScope) lines.push(`* ${s.item}`);
  lines.push('*Out-of-Scope:*');
  for (const s of doc.outOfScope) lines.push(`* ${s.item}`);
  return lines.join('\n');
}
