@extends('layouts.home')

@section('head')

@stop

@section('content')
    <main id="page" class="home">
        <div class="row">
            <div class="small-12 columns">
                <article>
                    <header class="entry-header">
                        <div class="row">
                            <div class="small-12 columns">
                                <h1>Registrieren Sie sich im Ehrich DC CRM System</h1>
                            </div>
                        </div>
                    </header>
                    <div class="entry-content">
                        <p class="centered">
                            <div class="row">
                                <div class="large-6 large-centered columns">
                                    {{ Form::open(array('route' => 'register', 'method' => 'POST')) }}
                                    @if (count($errors) > 0)
                                        <div class="alert callout" data-closable>
                                            <h5>Bitte korrigieren Sie folgende Fehler:</h5>
                                            <ul>
                                                @foreach ($errors->all() as $error)
                                                    <li>{{ $error }}</li>
                                                @endforeach
                                            </ul>
                                            <button class="close-button" aria-label="Schließen" type="button"
                                                    data-close>
                                                <span aria-hidden="true">&times;</span>
                                            </button>
                                        </div>
                        @endif
                        {{ csrf_field() }}
                        <p>
                            {{ Form::label('labemail', 'Ihre E-Mail Adresse:') }}
                            {{ Form::email('lab[user][email]', null, ['required', 'placeholder' => 'beispiel@email.de']) }}
                        </p>

                        <p>
                            {{ Form::label('password', 'Ihr Passwort:') }}
                            {{ Form::password('lab[user][password]' , null, ['required', 'placeholder' => 'Mindestens 6 Zeichen']) }}
                            {{ Form::label('check', 'Passwort bestätigen:') }}
                            {{ Form::password('lab[user][password_confirmation]', null, ['required', 'placeholder' => 'Passwort wiederholen']) }}
                        </p>
                        <p>
                            {{ Form::label('labname', 'Name Ihres Labors:')}}
                            {{ Form::text('lab[lab][name]', null, ['required', 'placeholder' => 'z.B. Zahnlabor Schmidt'])}}
                        </p>
                        <p>
                            {{ Form::label('ansprechpartner', 'Ihr Name:')}}
                            {{ Form::text('lab[lab][labmeta][contact_person]', null, ['required', 'placeholder' => 'Vor- und Nachname'])}}
                        </p>

                        <p>
                            {{ Form::button('Jetzt registrieren', ['type' => 'submit', 'class' => 'button']) }}
                        </p>
                        {{ Form::close() }}
                    </div>
            </div>
        </div>
        </article>
        </div>
        </div>
    </main>
@stop