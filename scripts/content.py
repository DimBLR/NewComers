"""Validate the public catalog before packaging it into the portal."""
import json
import re
from datetime import date
from pathlib import Path

def load_catalog(path, art):
    data = json.loads(Path(path).read_text())
    if set(data) != {'projects','videos','schedule','news','team'}:
        raise ValueError('Неизвестный публичный раздел')
    for section, fields in {
        'projects': ('id', 'name', 'image', 'genre'),
        'videos': ('id', 'group', 'name'),
        'news': ('title', 'date'),
        'schedule': ('title', 'season', 'episode', 'date')
    }.items():
        rows = data[section]
        if not isinstance(rows, list):
            raise ValueError(section)
        ids = set()
        for row in rows:
            allowed = set(fields)
            if section == 'news':
                allowed.add('body')
            if set(row) - allowed:
                raise ValueError(f'{section}: поле отсутствует в публичной схеме')
            for field in fields:
                if field in ('season', 'episode'):
                    if type(row[field]) is not int or row[field] < 1:
                        raise ValueError(f'{section}: {field}')
                elif not isinstance(row[field], str) or not row[field].strip():
                    raise ValueError(f'{section}: {field}')
            if 'date' in fields:
                date.fromisoformat(row['date'])
            if 'id' in fields:
                if row['id'] in ids:
                    raise ValueError(f'{section}: duplicate id {row["id"]}')
                ids.add(row['id'])
                image = row.get('image', row['id'])
                if not re.fullmatch(r'[A-Za-z0-9_-]+', image) or not (art / (image+'.jpg')).is_file():
                    raise ValueError(f'{section}: missing poster {image}')
    team = data['team']
    if set(team) != {'name','summary','members'}:
        raise ValueError('Неизвестные поля команды')
    if not all(isinstance(team[k], str) and team[k].strip() for k in ('name','summary')):
        raise ValueError('team')
    if not isinstance(team['members'], list) or not all(
        set(member) == {'name','role'} and all(isinstance(member[k], str) and member[k].strip() for k in ('name','role'))
        for member in team['members']
    ):
        raise ValueError('team.members')
    return data
