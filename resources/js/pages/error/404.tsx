import React from 'react';
import { ErrorView, ErrorViewProps } from './error-view';

export default function Error404Page(props: Partial<ErrorViewProps>) {
    return <ErrorView status={404} {...props} />;
}
