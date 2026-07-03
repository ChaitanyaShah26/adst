"""Generate professional dataset-specific visualizations as Chart.js configs.

The agent intelligently selects which charts to generate based on:
- Dataset shape (rows × columns)
- Feature types (numeric vs categorical)
- Problem type (classification / regression / clustering)
- Data quality (missing values, outliers)
- Feature cardinality and distributions
"""
import json
import pandas as pd
import numpy as np


def generate_visualizations(filepath: str, target: str, prob_type: str) -> list[dict]:
    """Analyze dataset and generate the most relevant professional charts."""
    try:
        df = pd.read_csv(filepath)
    except Exception:
        return []

    # ── Analyze dataset characteristics ──
    n_rows, n_cols = df.shape
    numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
    cat_cols = df.select_dtypes(exclude=[np.number]).columns.tolist()
    if target in numeric_cols:
        numeric_cols.remove(target)
    if target in cat_cols:
        cat_cols.remove(target)

    has_target = target in df.columns
    target_is_numeric = has_target and pd.api.types.is_numeric_dtype(df[target])
    n_numeric = len(numeric_cols)
    n_cat = len(cat_cols)
    missing_cols = [c for c in df.columns if df[c].isnull().sum() > 0]

    # Determine dataset profile
    is_wide = n_numeric > 20  # Many features
    is_narrow = n_numeric <= 5
    is_large = n_rows > 10000
    is_small = n_rows < 200
    has_enough_numeric = n_numeric >= 2
    has_categorical = n_cat > 0

    charts = []

    # ── 1. Target Distribution (always if target exists) ──
    if has_target:
        try:
            if prob_type == "classification":
                vc = df[target].value_counts()
                total = vc.sum()
                charts.append({
                    "id": "target_distribution",
                    "title": f"Class Distribution — `{target}`",
                    "type": "doughnut",
                    "labels": [str(x) for x in vc.index.tolist()],
                    "data": vc.values.tolist(),
                    "colors": _palette(len(vc)),
                    "annotations": {str(k): f"{v/total*100:.1f}%" for k, v in zip(vc.index, vc.values)},
                })
            elif target_is_numeric:
                s = df[target].dropna()
                counts, bins = np.histogram(s, bins=min(30, max(10, n_rows // 100)))
                charts.append({
                    "id": "target_distribution",
                    "title": f"Distribution of `{target}`",
                    "type": "bar",
                    "labels": [f"{bins[i]:.2f}" for i in range(len(counts))],
                    "data": counts.tolist(),
                    "colors": ["rgba(99,102,241,0.65)"] * len(counts),
                    "stats": {
                        "mean": round(float(s.mean()), 4),
                        "median": round(float(s.median()), 4),
                        "std": round(float(s.std()), 4),
                        "skew": round(float(s.skew()), 4),
                    },
                })
        except Exception:
            pass

    # ── 2. Correlation Heatmap (if enough numeric features) ──
    if has_enough_numeric:
        try:
            all_numeric = df[numeric_cols + ([target] if target_is_numeric else [])].select_dtypes(include=[np.number])
            if len(all_numeric.columns) >= 2:
                # If too many features, pick top variance ones
                if len(all_numeric.columns) > 15:
                    variances = all_numeric.var().sort_values(ascending=False)
                    top_cols = variances.index[:15].tolist()
                    all_numeric = all_numeric[top_cols]
                corr = all_numeric.corr()
                cols = corr.columns.tolist()
                matrix = []
                for i, row_name in enumerate(cols):
                    for j, col_name in enumerate(cols):
                        matrix.append({"x": col_name, "y": row_name, "v": round(corr.iloc[i, j], 3)})
                charts.append({
                    "id": "correlation_heatmap",
                    "title": "Feature Correlation Matrix",
                    "type": "heatmap",
                    "labels": cols,
                    "data": matrix,
                })
        except Exception:
            pass

    # ── 3. Pair Plot (if moderate number of numeric features) ──
    if has_enough_numeric and n_numeric <= 10:
        try:
            pair_cols = numeric_cols[:min(5, n_numeric)]
            if len(pair_cols) >= 2:
                sample_df = df[pair_cols].dropna()
                if has_target and prob_type == "classification" and target in df.columns:
                    sample_df = df[pair_cols + [target]].dropna()
                sample = sample_df.sample(min(300, len(sample_df)), random_state=42)
                pairs = []
                for i, x_col in enumerate(pair_cols):
                    for j, y_col in enumerate(pair_cols):
                        pairs.append({
                            "x_label": x_col,
                            "y_label": y_col,
                            "data": sample[[x_col, y_col]].values.tolist(),
                            "is_diagonal": i == j,
                        })
                if has_target and prob_type == "classification" and target in sample.columns:
                    for p in pairs:
                        groups = {}
                        for _, row in sample[[p["x_label"], p["y_label"], target]].iterrows():
                            cls = str(row[target])
                            if cls not in groups:
                                groups[cls] = []
                            groups[cls].append([float(row.iloc[0]), float(row.iloc[1])])
                        p["groups"] = [{"label": k, "data": v} for k, v in groups.items()]
                charts.append({
                    "id": "pair_plot",
                    "title": "Pair Plot (Feature Matrix)",
                    "type": "pair_plot",
                    "labels": pair_cols,
                    "pairs": pairs,
                    "color_by": target if has_target and prob_type == "classification" else None,
                })
        except Exception:
            pass

    # ── 4. Histograms (if numeric features exist) ──
    if has_enough_numeric:
        try:
            histograms = []
            for col in numeric_cols[:8]:
                s = df[col].dropna()
                if s.nunique() < 2:
                    continue
                n_bins = min(25, max(10, len(s) // 50))
                counts, bins = np.histogram(s, bins=n_bins)
                histograms.append({
                    "label": col,
                    "counts": counts.tolist(),
                    "bins": [round(float(b), 4) for b in bins],
                    "mean": round(float(s.mean()), 4),
                    "std": round(float(s.std()), 4),
                    "skew": round(float(s.skew()), 4),
                    "kurtosis": round(float(s.kurtosis()), 4),
                })
            if histograms:
                charts.append({
                    "id": "histograms",
                    "title": "Feature Distributions (Histograms)",
                    "type": "histograms",
                    "data": histograms,
                })
        except Exception:
            pass

    # ── 5. Box Plot (if numeric features exist) ──
    if has_enough_numeric:
        try:
            top_numeric = numeric_cols[:min(10, n_numeric)]
            if top_numeric:
                box_data = []
                for col in top_numeric:
                    s = df[col].dropna()
                    if s.nunique() < 2:
                        continue
                    q1, q3 = float(s.quantile(0.25)), float(s.quantile(0.75))
                    iqr = q3 - q1
                    median = float(s.quantile(0.5))
                    lower_fence = max(float(s.min()), q1 - 1.5 * iqr)
                    upper_fence = min(float(s.max()), q3 + 1.5 * iqr)
                    outliers = int(((s < lower_fence) | (s > upper_fence)).sum())
                    kde_x, kde_y = _compute_kde(s.values, 200)
                    box_data.append({
                        "label": col,
                        "min": round(lower_fence, 4),
                        "q1": round(q1, 4),
                        "median": round(median, 4),
                        "q3": round(q3, 4),
                        "max": round(upper_fence, 4),
                        "mean": round(float(s.mean()), 4),
                        "outliers": outliers,
                        "iqr": round(iqr, 4),
                        "kde_x": [round(float(v), 4) for v in kde_x],
                        "kde_y": [round(float(v), 4) for v in kde_y],
                    })
                if box_data:
                    charts.append({
                        "id": "box_plot",
                        "title": "Feature Distributions (Box + Violin)",
                        "type": "box",
                        "data": box_data,
                    })
        except Exception:
            pass

    # ── 6. Violin Plot (if moderate numeric features) ──
    if has_enough_numeric and n_numeric <= 8:
        try:
            violin_cols = numeric_cols[:6]
            violin_data = []
            for col in violin_cols:
                s = df[col].dropna()
                if s.nunique() < 2:
                    continue
                kde_x, kde_y = _compute_kde(s.values, 200)
                violin_data.append({
                    "label": col,
                    "kde_x": [round(float(v), 4) for v in kde_x],
                    "kde_y": [round(float(v), 4) for v in kde_y],
                    "median": round(float(s.median()), 4),
                    "q1": round(float(s.quantile(0.25)), 4),
                    "q3": round(float(s.quantile(0.75)), 4),
                })
            if violin_data:
                charts.append({
                    "id": "violin_plot",
                    "title": "Feature Distributions (Violin Plot)",
                    "type": "violin",
                    "data": violin_data,
                })
        except Exception:
            pass

    # ── 7. KDE Plot (if numeric features exist) ──
    if has_enough_numeric and n_numeric >= 2:
        try:
            kde_cols = numeric_cols[:min(5, n_numeric)]
            series = []
            for col in kde_cols:
                s = df[col].dropna()
                if s.nunique() < 2:
                    continue
                kde_x, kde_y = _compute_kde(s.values, 300)
                series.append({
                    "label": col,
                    "x": [round(float(v), 4) for v in kde_x],
                    "y": [round(float(v), 4) for v in kde_y],
                })
            if series:
                charts.append({
                    "id": "kde_plot",
                    "title": "Kernel Density Estimation (KDE)",
                    "type": "kde",
                    "data": series,
                })
        except Exception:
            pass

    # ── 8. Count Plots (categorical features) ──
    if has_categorical:
        try:
            for col in cat_cols[:3]:
                vc = df[col].value_counts().head(12)
                total = vc.sum()
                charts.append({
                    "id": f"count_plot_{col}",
                    "title": f"Count Plot — `{col}`",
                    "type": "bar",
                    "labels": [str(x) for x in vc.index.tolist()],
                    "data": vc.values.tolist(),
                    "colors": _palette(len(vc)),
                    "y_label": "Count",
                    "annotations": {str(k): f"{v/total*100:.1f}%" for k, v in zip(vc.index, vc.values)},
                })
        except Exception:
            pass

    # ── 9. Grouped Bar (classification: feature means by class) ──
    if prob_type == "classification" and has_target and has_enough_numeric:
        try:
            bar_cols = numeric_cols[:min(6, n_numeric)]
            if bar_cols:
                grouped = df.groupby(target)[bar_cols].mean()
                charts.append({
                    "id": "bar_plot_grouped",
                    "title": f"Feature Means by `{target}`",
                    "type": "bar_grouped",
                    "labels": bar_cols,
                    "groups": [
                        {"label": str(cls), "data": [round(float(grouped.loc[cls, c]), 4) for c in bar_cols]}
                        for cls in grouped.index
                    ],
                    "colors": _palette(len(grouped)),
                })
        except Exception:
            pass

    # ── 10. ECDF (regression target or first numeric) ──
    try:
        ecdf_col = target if target_is_numeric else (numeric_cols[0] if numeric_cols else None)
        if ecdf_col and ecdf_col in df.columns:
            sorted_vals = np.sort(df[ecdf_col].dropna().values)
            if len(sorted_vals) > 10:
                cumulative = np.arange(1, len(sorted_vals) + 1) / len(sorted_vals)
                step = max(1, len(sorted_vals) // 150)
                charts.append({
                    "id": "line_plot_ecdf",
                    "title": f"ECDF — `{ecdf_col}`",
                    "type": "line",
                    "labels": [f"{sorted_vals[i]:.2f}" for i in range(0, len(sorted_vals), step)],
                    "data": [round(float(cumulative[i]), 4) for i in range(0, len(cumulative), step)],
                    "y_label": "Cumulative Probability",
                    "stats": {
                        "min": round(float(sorted_vals.min()), 4),
                        "p25": round(float(np.percentile(sorted_vals, 25)), 4),
                        "median": round(float(np.percentile(sorted_vals, 50)), 4),
                        "p75": round(float(np.percentile(sorted_vals, 75)), 4),
                        "max": round(float(sorted_vals.max()), 4),
                    },
                })
    except Exception:
        pass

    # ── 11. Confusion Matrix (classification only) ──
    if prob_type == "classification" and has_target:
        try:
            from sklearn.ensemble import RandomForestClassifier
            from sklearn.model_selection import train_test_split
            from sklearn.metrics import confusion_matrix
            usable = df[numeric_cols + [target]].dropna() if target_is_numeric else None
            if usable is not None and len(usable.columns) >= 2 and len(usable) > 20:
                X = usable.drop(columns=[target])
                y = usable[target]
                if len(X.columns) > 0:
                    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
                    clf = RandomForestClassifier(n_estimators=50, random_state=42)
                    clf.fit(X_train, y_train)
                    y_pred = clf.predict(X_test)
                    cm = confusion_matrix(y_test, y_pred)
                    classes = [str(c) for c in clf.classes_]
                    matrix = []
                    for i, actual in enumerate(classes):
                        for j, predicted in enumerate(classes):
                            matrix.append({"actual": actual, "predicted": predicted, "value": int(cm[i][j])})
                    charts.append({
                        "id": "confusion_matrix",
                        "title": "Confusion Matrix (Random Forest)",
                        "type": "confusion_matrix",
                        "labels": classes,
                        "data": matrix,
                    })
        except Exception:
            pass

    # ── 12. ROC Curve (binary classification only) ──
    if prob_type == "classification" and has_target:
        try:
            from sklearn.ensemble import RandomForestClassifier
            from sklearn.model_selection import train_test_split
            from sklearn.metrics import roc_curve, auc
            usable = df[numeric_cols + [target]].dropna() if target_is_numeric else None
            if usable is not None and len(usable.columns) >= 2 and len(usable) > 20:
                X = usable.drop(columns=[target])
                y = usable[target]
                if len(X.columns) > 0 and len(y.unique()) == 2:
                    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
                    clf = RandomForestClassifier(n_estimators=50, random_state=42)
                    clf.fit(X_train, y_train)
                    y_proba = clf.predict_proba(X_test)[:, 1]
                    fpr, tpr, _ = roc_curve(y_test, y_proba)
                    roc_auc = auc(fpr, tpr)
                    step = max(1, len(fpr) // 100)
                    charts.append({
                        "id": "roc_curve",
                        "title": f"ROC Curve (AUC = {roc_auc:.4f})",
                        "type": "roc_curve",
                        "data": {
                            "fpr": [round(float(fpr[i]), 4) for i in range(0, len(fpr), step)],
                            "tpr": [round(float(tpr[i]), 4) for i in range(0, len(tpr), step)],
                        },
                        "stats": {"auc": round(float(roc_auc), 4)},
                    })
        except Exception:
            pass

    # ── 13. Residual Plot (regression only) ──
    if prob_type == "regression" and has_target and target_is_numeric:
        try:
            from sklearn.ensemble import RandomForestRegressor
            from sklearn.model_selection import train_test_split
            usable = df[numeric_cols + [target]].dropna()
            if len(usable.columns) >= 2 and len(usable) > 20:
                X = usable.drop(columns=[target])
                y = usable[target]
                if len(X.columns) > 0:
                    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
                    reg = RandomForestRegressor(n_estimators=50, random_state=42)
                    reg.fit(X_train, y_train)
                    y_pred = reg.predict(X_test)
                    residuals = y_test.values - y_pred
                    sample_idx = np.random.RandomState(42).choice(len(residuals), min(400, len(residuals)), replace=False)
                    charts.append({
                        "id": "residual_plot",
                        "title": "Residual Analysis",
                        "type": "scatter",
                        "x_label": "Predicted Values",
                        "y_label": "Residuals",
                        "data": [[round(float(y_pred[i]), 4), round(float(residuals[i]), 4)] for i in sample_idx],
                        "stats": {
                            "mean_residual": round(float(residuals.mean()), 4),
                            "std_residual": round(float(residuals.std()), 4),
                        },
                    })
        except Exception:
            pass

    # ── 14. Predicted vs Actual (regression only) ──
    if prob_type == "regression" and has_target and target_is_numeric:
        try:
            from sklearn.ensemble import RandomForestRegressor
            from sklearn.model_selection import train_test_split
            usable = df[numeric_cols + [target]].dropna()
            if len(usable.columns) >= 2 and len(usable) > 20:
                X = usable.drop(columns=[target])
                y = usable[target]
                if len(X.columns) > 0:
                    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)
                    reg = RandomForestRegressor(n_estimators=50, random_state=42)
                    reg.fit(X_train, y_train)
                    y_pred = reg.predict(X_test)
                    sample_idx = np.random.RandomState(42).choice(len(y_test), min(400, len(y_test)), replace=False)
                    points = [[round(float(y_test.values[i]), 4), round(float(y_pred[i]), 4)] for i in sample_idx]
                    all_vals = y_test.values
                    line_min, line_max = float(all_vals.min()), float(all_vals.max())
                    charts.append({
                        "id": "pred_vs_actual",
                        "title": "Predicted vs Actual Values",
                        "type": "pred_vs_actual",
                        "x_label": "Actual",
                        "y_label": "Predicted",
                        "data": points,
                        "trendline": {
                            "x": [round(line_min, 4), round(line_max, 4)],
                            "y": [round(line_min, 4), round(line_max, 4)],
                        },
                        "stats": {
                            "r_squared": round(float(reg.score(X_test, y_test)), 4),
                            "rmse": round(float(np.sqrt(((y_test.values - y_pred) ** 2).mean())), 4),
                            "mae": round(float(np.abs(y_test.values - y_pred).mean()), 4),
                        },
                    })
        except Exception:
            pass

    # ── 15. Missing Values (if any) ──
    if missing_cols:
        try:
            missing = df[missing_cols].isnull().sum().sort_values(ascending=False)
            total_rows = len(df)
            pcts = [round(v / total_rows * 100, 2) for v in missing.values]
            charts.append({
                "id": "missing_values",
                "title": "Missing Values Analysis",
                "type": "bar",
                "labels": missing.index.tolist(),
                "data": pcts,
                "colors": [
                    "rgba(239,68,68,0.8)" if p > 50 else
                    "rgba(245,158,11,0.8)" if p > 10 else
                    "rgba(16,185,129,0.8)"
                    for p in pcts
                ],
                "y_label": "% Missing",
            })
        except Exception:
            pass

    # ── 16. Feature Importance (if enough data) ──
    if has_enough_numeric and has_target and n_rows > 20:
        try:
            from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
            usable = df[numeric_cols + [target]].dropna() if target_is_numeric else None
            if usable is not None and len(usable.columns) >= 2:
                X = usable.drop(columns=[target])
                y = usable[target]
                if len(X.columns) > 0 and len(X) > 10:
                    model = (
                        RandomForestRegressor(n_estimators=50, random_state=42)
                        if prob_type == "regression"
                        else RandomForestClassifier(n_estimators=50, random_state=42)
                    )
                    model.fit(X, y)
                    fi = sorted(
                        zip(X.columns.tolist(), model.feature_importances_.tolist()),
                        key=lambda x: x[1], reverse=True,
                    )[:12]
                    charts.append({
                        "id": "feature_importance",
                        "title": "Feature Importance (Random Forest)",
                        "type": "bar_horizontal",
                        "labels": [f[0] for f in fi],
                        "data": [round(f[1], 4) for f in fi],
                        "colors": _gradient_palette(len(fi)),
                    })
        except Exception:
            pass

    # ── 17. Scatter Plot (top 2 numeric features) ──
    if has_enough_numeric:
        try:
            scatter_cols = numeric_cols[:2]
            if len(scatter_cols) >= 2:
                sample = df[scatter_cols].dropna().sample(min(600, len(df)), random_state=42)
                charts.append({
                    "id": "scatter_plot",
                    "title": f"Scatter Plot — {scatter_cols[0]} vs {scatter_cols[1]}",
                    "type": "scatter",
                    "x_label": scatter_cols[0],
                    "y_label": scatter_cols[1],
                    "data": sample.values.tolist(),
                })
        except Exception:
            pass

    # ── 18. Scatter with Regression (if regression) ──
    if prob_type == "regression" and has_enough_numeric and has_target and target_is_numeric:
        try:
            feat_cols = numeric_cols[:2]
            if len(feat_cols) >= 2:
                sample = df[feat_cols].dropna().sample(min(500, len(df)), random_state=42)
                x, y = sample.iloc[:, 0].values, sample.iloc[:, 1].values
                slope, intercept = np.polyfit(x, y, 1)
                x_line = np.linspace(x.min(), x.max(), 50)
                y_line = slope * x_line + intercept
                r_val = round(float(np.corrcoef(x, y)[0, 1]), 3)
                charts.append({
                    "id": "scatter_regression",
                    "title": f"{feat_cols[0]} vs {feat_cols[1]} (Regression)",
                    "type": "scatter",
                    "x_label": feat_cols[0],
                    "y_label": feat_cols[1],
                    "data": sample.values.tolist(),
                    "trendline": {"x": x_line.tolist(), "y": y_line.tolist()},
                    "stats": {"r": r_val, "r_squared": round(r_val ** 2, 3), "slope": round(float(slope), 4)},
                })
        except Exception:
            pass

    return charts


def _compute_kde(values: np.ndarray, n_points: int = 200) -> tuple[np.ndarray, np.ndarray]:
    """Compute Gaussian KDE over a grid."""
    s = values[~np.isnan(values)]
    if len(s) < 2:
        return np.array([0, 1]), np.array([0, 0])
    std = s.std()
    if std == 0:
        std = 1.0
    bw = 1.06 * std * len(s) ** (-0.2)
    x_min = s.min() - 3 * bw
    x_max = s.max() + 3 * bw
    x_grid = np.linspace(x_min, x_max, n_points)
    y_grid = np.zeros_like(x_grid)
    for xi in s:
        y_grid += np.exp(-0.5 * ((x_grid - xi) / bw) ** 2)
    y_grid /= len(s) * bw * np.sqrt(2 * np.pi)
    return x_grid, y_grid


def _palette(n: int) -> list[str]:
    base = [
        "rgba(99,102,241,0.75)", "rgba(245,158,11,0.75)", "rgba(16,185,129,0.75)",
        "rgba(239,68,68,0.75)", "rgba(168,85,247,0.75)", "rgba(14,165,233,0.75)",
        "rgba(236,72,153,0.75)", "rgba(234,179,8,0.75)", "rgba(20,184,166,0.75)",
        "rgba(249,115,22,0.75)", "rgba(139,92,246,0.75)", "rgba(6,182,212,0.75)",
    ]
    return [base[i % len(base)] for i in range(n)]


def _gradient_palette(n: int) -> list[str]:
    base = [
        "rgba(99,102,241,0.9)", "rgba(99,102,241,0.78)", "rgba(99,102,241,0.66)",
        "rgba(99,102,241,0.54)", "rgba(99,102,241,0.42)",
    ]
    return [base[i % len(base)] for i in range(n)]
