import assert from 'node:assert/strict';
import test from 'node:test';
import { createProjectIdentifier, createProjectSlug, getProjectProgress } from './projectsLogic';

test('createProjectSlug normalizes names and avoids existing slugs', () => {
  assert.equal(createProjectSlug('Field Notes', []), 'field-notes');
  assert.equal(createProjectSlug('Field Notes', [{ slug: 'field-notes' }]), 'field-notes-2');
  assert.equal(createProjectSlug('مشروع عربي', []), 'project');
});

test('createProjectIdentifier keeps a short uppercase task prefix', () => {
  assert.equal(createProjectIdentifier('Atlas Research Hub'), 'ATLASR');
  assert.equal(createProjectIdentifier('ملاحظات'), '');
});

test('getProjectProgress counts completed tasks belonging to the project', () => {
  assert.deepEqual(
    getProjectProgress('p1', [
      { projectId: 'p1', status: 'completed' },
      { projectId: 'p1', status: 'backlog' },
      { projectId: 'p2', status: 'completed' },
    ]),
    { completed: 1, total: 2 }
  );
});