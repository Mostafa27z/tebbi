import React from 'react';
import { ErrorView, ErrorViewProps } from './error/error-view';

export default function ErrorPage(props: ErrorViewProps) {
    return <ErrorView {...props} />;
}
