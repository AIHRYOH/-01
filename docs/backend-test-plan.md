# バックエンドテストの構造化

## 目的

FastAPIバックエンドのテストを、pytestとAAA（Arrange-Act-Assert）パターンを使用して構造化する。

## テスト構成

- テストディレクトリ: `tests/backend/`
- 共通フィクスチャ: `tests/backend/conftest.py`
- テストフレームワーク: `pytest`
- HTTPテストクライアント: FastAPIの`TestClient`

## テストパターン

各テストは次の順序で記述する。

1. **Arrange（準備）**: テストデータ、フィクスチャ、初期状態を準備する。
2. **Act（実行）**: 対象のAPIエンドポイントへリクエストを送る。
3. **Assert（検証）**: HTTPステータス、レスポンス内容、データ変更を検証する。

## 共通フィクスチャ

`conftest.py`で次を提供する。

- `TestClient`インスタンス
- テスト前の活動データのコピー
- テスト後の活動データの復元

## 対象テスト

- 活動一覧の取得
- 正常な参加登録
- 重複登録の拒否
- 存在しない活動への登録拒否
- 正常な登録解除
- 登録解除対象の参加者が存在しない場合の拒否

## テスト実行

```bash
/workspaces/-01/.venv/bin/python -m pytest -q
```

backendテストだけを実行する場合は次を使用する。

```bash
/workspaces/-01/.venv/bin/python -m pytest tests/backend -q
```

## 依存関係

`requirements.txt`には次を含める。

- `pytest`
- `fastapi`
- `httpx`
- `httpx2`
